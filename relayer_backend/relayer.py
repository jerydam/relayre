import os
import json
import asyncio
import uuid
import httpx
import logging
import mnemonic
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta

from fastapi import FastAPI, HTTPException, Header, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv

from web3 import Web3
from eth_account import Account
from supabase import create_client, Client
from supabase.lib.client_options import ClientOptions

# --- CONFIGURATION ---
load_dotenv()

# Logger Setup
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("RelayerService")

# Enable HD Wallet features
Account.enable_unaudited_hdwallet_features()

MASTER_MNEMONIC = os.getenv("MASTER_MNEMONIC")
if not MASTER_MNEMONIC:
    logger.critical("⚠️ MASTER_MNEMONIC is missing! Relayer cannot sign transactions.")

# --- SUPABASE INIT (DNS FIX) ---
supabase_url = os.getenv("SUPABASE_URL", "")
supabase_key = os.getenv("SUPABASE_KEY", "")

# Custom options to prevent DNS timeouts
supabase_options = ClientOptions(
    postgrest_client_timeout=15,
    storage_client_timeout=15
)

try:
    supabase: Client = create_client(supabase_url, supabase_key, options=supabase_options)
except Exception as e:
    print(f"❌ Supabase Init Failed: {e}")

# RPC Configuration Map
RPC_URLS = {
    1: os.getenv("RPC_URL_1", "https://eth.llamarpc.com"),
    8453: os.getenv("RPC_URL_8453", "https://mainnet.base.org"),
    42220: os.getenv("RPC_URL_42220", "https://forno.celo.org"),
    42161: os.getenv("RPC_URL_42161", "https://arb1.arbitrum.io/rpc"),
    137: os.getenv("RPC_URL_137", "https://polygon-rpc.com"),
    1135: os.getenv("RPC_URL_1135", "https://rpc.lisk.com"),
}

# --- CORE UTILITIES ---

class KeyManager:
    def __init__(self, mnemonic_phrase: str):
        self.mnemonic = mnemonic_phrase

    def get_account(self, index: int) -> Account:
        path = f"m/44'/60'/0'/0/{index}"
        return Account.from_mnemonic(self.mnemonic, account_path=path)

    def get_address(self, index: int) -> str:
        return self.get_account(index).address

key_manager = KeyManager(MASTER_MNEMONIC) if MASTER_MNEMONIC else None
wallet_locks = {}

async def get_wallet_lock(wallet_index: int):
    if wallet_index not in wallet_locks:
        wallet_locks[wallet_index] = asyncio.Lock()
    return wallet_locks[wallet_index]

def get_function_selector(signature: str) -> str:
    signature = signature.replace(" ", "")
    return Web3.keccak(text=signature)[:4].hex()

async def get_web3(chain_id: int) -> Web3:
    url = RPC_URLS.get(chain_id)
    if not url:
        raise HTTPException(status_code=400, detail=f"Chain ID {chain_id} not supported.")
    w3 = Web3(Web3.HTTPProvider(url))
    if not w3.is_connected():
        raise HTTPException(status_code=500, detail=f"Failed to connect to RPC for chain {chain_id}")
    return w3

class ContractFetcher:
    def __init__(self):
        # Configuration mapping: Chain ID -> { Primary (Etherscan), Fallback (Blockscout) }
        self.chain_configs = {
            1: { # Ethereum
                "primary": {"url": "https://api.etherscan.io/v2/api", "key": os.getenv("ETHERSCAN_API_KEY"), "type": "etherscan", "chainid": "1"},
                "fallback": {"url": "https://eth.blockscout.com/api", "type": "blockscout"}
            },
            8453: { # Base
                "primary": {"url": "https://api.basescan.org/api", "key": os.getenv("BASESCAN_API_KEY"), "type": "etherscan"},
                "fallback": {"url": "https://base.blockscout.com/api", "type": "blockscout"}
            },
            42220: { # Celo
                "primary": {"url": "https://api.celoscan.io/api", "key": os.getenv("CELOSCAN_API_KEY"), "type": "etherscan"},
                "fallback": {"url": "https://celo.blockscout.com/api", "type": "blockscout"}
            },
            42161: { # Arbitrum
                "primary": {"url": "https://api.arbiscan.io/api", "key": os.getenv("ARBISCAN_API_KEY"), "type": "etherscan"},
                "fallback": {"url": "https://arbitrum.blockscout.com/api", "type": "blockscout"}
            },
            137: { # Polygon
                "primary": {"url": "https://api.polygonscan.com/api", "key": os.getenv("POLYGONSCAN_API_KEY"), "type": "etherscan"},
                "fallback": {"url": "https://polygon.blockscout.com/api", "type": "blockscout"}
            },
            1135: { # Lisk (Primary is Blockscout)
                "primary": {"url": "https://blockscout.lisk.com/api", "key": os.getenv("LISK_BLOCKSCOUT_API_KEY"), "type": "blockscout"},
                "fallback": None 
            },
        }
        self.sourcify_url = "https://sourcify.dev/server"

    async def fetch_abi(self, chain_id: int, address: str) -> list:
        clean_address = Web3.to_checksum_address(address)
        config = self.chain_configs.get(chain_id)

        if not config:
            print(f"⚠️ No explorer config for Chain ID {chain_id}")
            return []

        # 1. Try Primary Explorer
        try:
            print(f"🔍 Attempting Primary Fetch ({config['primary']['type']}) for {clean_address}...")
            if config['primary']['type'] == 'etherscan':
                return await self._fetch_etherscan(config['primary'], clean_address)
            elif config['primary']['type'] == 'blockscout':
                return await self._fetch_blockscout(config['primary'], clean_address)
        except Exception as e:
            print(f"⚠️ Primary fetch failed: {e}")

        # 2. Try Fallback Explorer (Blockscout)
        if config.get('fallback'):
            try:
                print(f"🔄 Attempting Fallback Fetch (Blockscout) for {clean_address}...")
                return await self._fetch_blockscout(config['fallback'], clean_address)
            except Exception as e:
                print(f"⚠️ Fallback fetch failed: {e}")

        # 3. Try Sourcify (Last Resort)
        try:
            print(f"🔄 Attempting Sourcify Fetch for {clean_address}...")
            return await self._fetch_sourcify(chain_id, clean_address)
        except Exception as e:
            print(f"❌ All fetch methods failed: {e}")
            raise ValueError("Could not fetch ABI. Contract may not be verified.")

    async def _fetch_etherscan(self, config, address):
        """Handle Etherscan V2 API"""
        params = {
            "module": "contract",
            "action": "getabi",
            "address": address,
            "apikey": config['key'] or ""
        }
        
        # Some V2 APIs require chainid parameter
        if 'chainid' in config:
            params['chainid'] = config['chainid']

        headers = {"User-Agent": "Mozilla/5.0"}

        async with httpx.AsyncClient(timeout=15.0, http2=False, follow_redirects=True) as client:
            response = await client.get(config['url'], params=params, headers=headers)
            response.raise_for_status()
            data = response.json()

            if data.get("status") == "0":
                # Check specifically for "not verified" to trigger fallback
                if "not verified" in str(data.get("result", "")).lower():
                    raise ValueError("Contract not verified on Etherscan")
                raise ValueError(f"Etherscan Error: {data.get('result')}")
            
            return json.loads(data["result"])

    async def _fetch_blockscout(self, config, address):
        """Handle Blockscout API (Standardized across chains)"""
        # Blockscout uses ?module=contract&action=getabi&address=...
        params = {
            "module": "contract",
            "action": "getabi",
            "address": address
        }
        
        async with httpx.AsyncClient(timeout=15.0, http2=False, follow_redirects=True) as client:
            response = await client.get(config['url'], params=params)
            response.raise_for_status()
            data = response.json()

            # Blockscout often returns status "1" with result, or just result if REST API
            if data.get("status") == "0":
                raise ValueError(f"Blockscout Error: {data.get('message', 'Unknown')}")
            
            # Some Blockscout instances return the ABI string directly in 'result'
            # Others might return metadata. We assume standard Etherscan-compat format here.
            result = data.get("result")
            
            if not result or result == "Contract source code not verified":
                raise ValueError("Contract not verified on Blockscout")

            if isinstance(result, str):
                return json.loads(result)
            return result

    async def _fetch_sourcify(self, chain_id, address):
        """Handle Sourcify API"""
        url = f"{self.sourcify_url}/files/{chain_id}/{address}"
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
            if response.status_code == 404: raise ValueError("Not found on Sourcify")
            data = response.json()
            for file in data:
                if file['name'] == 'metadata.json':
                    return json.loads(file['content'])['output']['abi']
            raise ValueError("No ABI in Sourcify metadata")

    def extract_write_functions(self, abi: list) -> list:
        if not abi: return []
        writes = []
        for item in abi:
            if not isinstance(item, dict): continue
            # Filter for Write functions (nonpayable or payable)
            if item.get("type") == "function" and item.get("stateMutability") not in ["view", "pure"]:
                name = item.get("name", "")
                inputs = item.get("inputs", [])
                try:
                    types = [i.get("type") for i in inputs]
                    sig = f"{name}({','.join(types)})"
                    readable = [f"{i.get('name', 'arg')} ({i.get('type')})" for i in inputs]
                    writes.append({
                        "name": name,
                        "signature": sig,
                        "selector": get_function_selector(sig),
                        "inputs": readable
                    })
                except: continue
        return writes

contract_fetcher = ContractFetcher()

# --- PYDANTIC MODELS ---

class AllowedTarget(BaseModel):
    contractAddress: str
    allowedFunctions: List[str]

class RegisterRequest(BaseModel):
    name: str
    whitelist: Optional[List[AllowedTarget]] = None

class RelayRequest(BaseModel):
    to: str
    data: str
    chainId: int
    gasLimit: Optional[int] = None

class FetchAbiRequest(BaseModel):
    chainId: int
    contractAddress: str

class SettingsUpdateRequest(BaseModel):
    alert_threshold: float
    email_alerts: bool
    webhooks: List[Dict[str, Any]]

class WhitelistUpdateRequest(BaseModel):
    whitelist: List[AllowedTarget]

# --- API INIT ---

app = FastAPI(title="Web3 Relayer Service", version="2.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- AUTH MIDDLEWARE ---
async def get_developer_from_key(x_api_key: str = Header(..., alias="X-API-Key")):
    res = supabase.table("developers").select("*").eq("api_key", x_api_key).execute()
    if not res.data:
        raise HTTPException(status_code=401, detail="Invalid API Key")
    return res.data[0]

# --- ENDPOINTS ---

@app.get("/health")
def health_check():
    return {"status": "operational"}

@app.post("/register")
async def register_developer(request: RegisterRequest):
    try:
        # Check connection first
        try:
            res = supabase.table("developers").select("wallet_index").order("wallet_index", desc=True).limit(1).execute()
        except Exception as e:
            print(f"❌ SUPABASE CONNECTION ERROR: {e}")
            raise HTTPException(500, "Database connection failed. Check server logs.")

        next_index = res.data[0]['wallet_index'] + 1 if res.data else 0
        
        api_key = f"sk_{uuid.uuid4().hex}"
        gas_tank = key_manager.get_address(next_index)

        whitelist_json = {}
        if request.whitelist:
            for target in request.whitelist:
                if not Web3.is_address(target.contractAddress): raise HTTPException(400, "Invalid contract address")
                checksum = Web3.to_checksum_address(target.contractAddress)
                selectors = [("*" if s == "*" else get_function_selector(s)) for s in target.allowedFunctions]
                whitelist_json[checksum] = selectors

        data = {
            "name": request.name,
            "api_key": api_key,
            "wallet_index": next_index,
            "allowed_targets": whitelist_json,
            "settings": {"alert_threshold": 5.0, "email_alerts": True, "webhooks": []}
        }
        supabase.table("developers").insert(data).execute()
        
        return {"success": True, "apiKey": api_key, "gasTankAddress": gas_tank, "walletIndex": next_index}
    except HTTPException: raise
    except Exception as e:
        logger.error(f"Reg Error: {e}")
        raise HTTPException(500, str(e))

@app.get("/developer/me")
async def get_my_profile(developer: dict = Depends(get_developer_from_key)):
    gas_tank = key_manager.get_address(developer['wallet_index'])
    return {
        "success": True,
        "name": developer['name'],
        "gasTankAddress": gas_tank,
        "settings": developer.get('settings', {}),
        "whitelist": developer.get('allowed_targets', {})
    }

@app.put("/developer/settings")
async def update_settings(settings: SettingsUpdateRequest, developer: dict = Depends(get_developer_from_key)):
    try:
        supabase.table("developers").update({"settings": settings.dict()}).eq("id", developer['id']).execute()
        return {"success": True, "message": "Updated"}
    except Exception as e: raise HTTPException(500, str(e))

@app.post("/developer/whitelist")
async def update_whitelist(req: WhitelistUpdateRequest, developer: dict = Depends(get_developer_from_key)):
    try:
        whitelist_json = {}
        for target in req.whitelist:
            if not Web3.is_address(target.contractAddress): raise HTTPException(400, "Invalid address")
            checksum = Web3.to_checksum_address(target.contractAddress)
            selectors = [("*" if s == "*" else get_function_selector(s)) for s in target.allowedFunctions]
            whitelist_json[checksum] = selectors
        supabase.table("developers").update({"allowed_targets": whitelist_json}).eq("id", developer['id']).execute()
        return {"success": True, "whitelist": whitelist_json}
    except Exception as e: raise HTTPException(500, str(e))

@app.get("/developer/logs")
async def get_logs(limit: int = 50, developer: dict = Depends(get_developer_from_key)):
    res = supabase.table("relay_logs").select("*").eq("developer_id", developer['id']).order("created_at", desc=True).limit(limit).execute()
    return {"success": True, "logs": res.data}

@app.get("/developer/stats")
async def get_stats(developer: dict = Depends(get_developer_from_key)):
    try:
        seven_days = (datetime.utcnow() - timedelta(days=7)).isoformat()
        res = supabase.table("relay_logs").select("created_at,cost_native,status").eq("developer_id", developer['id']).gte("created_at", seven_days).execute()
        
        gas_by_hour = { (datetime.utcnow() - timedelta(hours=i)).strftime("%H:00"): 0.0 for i in range(24) }
        relays_by_day = { (datetime.utcnow() - timedelta(days=i)).strftime("%a"): {"name": (datetime.utcnow() - timedelta(days=i)).strftime("%a"), "successful": 0, "failed": 0} for i in range(7) }
        
        for log in (res.data or []):
            dt = datetime.fromisoformat(log['created_at'].replace('Z', '+00:00')).replace(tzinfo=None)
            if dt > datetime.utcnow() - timedelta(hours=24):
                gas_by_hour[dt.strftime("%H:00")] += float(log['cost_native'] or 0) / 1e18
            
            day = dt.strftime("%a")
            if day in relays_by_day:
                k = 'successful' if log['status'] == 'success' else 'failed'
                relays_by_day[day][k] += 1
                
        return {"success": True, "charts": {
            "lineData": [{"time": k, "spent": v} for k,v in reversed(list(gas_by_hour.items()))],
            "barData": list(relays_by_day.values())
        }}
    except Exception as e: raise HTTPException(500, str(e))

@app.post("/developer/roll-key")
async def roll_api_key(developer: dict = Depends(get_developer_from_key)):
    try:
        new_key = f"sk_{uuid.uuid4().hex}"
        supabase.table("developers").update({"api_key": new_key}).eq("id", developer['id']).execute()
        return {"success": True, "newApiKey": new_key}
    except Exception as e: raise HTTPException(500, str(e))

@app.post("/relay")
async def relay_tx(request: RelayRequest, bg: BackgroundTasks, developer: dict = Depends(get_developer_from_key)):
    try:
        if not key_manager: raise HTTPException(500, "Misconfigured")
        
        # Whitelist Check
        whitelist = developer.get('allowed_targets') or {}
        to_addr = Web3.to_checksum_address(request.to)
        
        if whitelist:
            if to_addr not in whitelist: 
                raise HTTPException(403, "Contract not allowed")
            
            # Extract function selector from data (first 4 bytes after 0x)
            if len(request.data) >= 10:  # 0x + 8 hex chars
                selector = f"0x{request.data[2:10]}"
                allowed_selectors = whitelist.get(to_addr, [])
                
                # Check if wildcard or specific selector is allowed
                if "*" not in allowed_selectors and selector not in allowed_selectors:
                    raise HTTPException(403, "Function not allowed for this contract")
        
        w3 = await get_web3(request.chainId)
        acc = key_manager.get_account(developer['wallet_index'])
        
        # Balance Check
        bal = w3.eth.get_balance(acc.address)
        if bal == 0: 
            raise HTTPException(402, f"Please fund {acc.address}")

        # Send
        lock = await get_wallet_lock(developer['wallet_index'])
        async with lock:
            nonce = w3.eth.get_transaction_count(acc.address, 'pending')
            
            # Use provided gasLimit or estimate
            gas_limit = request.gasLimit or 300000
            
            tx = {
                'to': to_addr,
                'data': request.data,
                'from': acc.address,
                'value': 0,
                'gas': gas_limit,
                'gasPrice': w3.eth.gas_price,
                'nonce': nonce,
                'chainId': request.chainId
            }
            
            signed = w3.eth.account.sign_transaction(tx, acc.key)
            tx_hash = w3.eth.send_raw_transaction(signed.raw_transaction).hex()
        
        bg.add_task(log_tx, developer['id'], tx_hash, request.chainId, to_addr, "0")
        return {"success": True, "txHash": tx_hash, "gasTankAddress": acc.address}
    
    except HTTPException: 
        raise
    except Exception as e: 
        logger.error(f"Relay error: {e}")
        raise HTTPException(500, str(e))

@app.post("/utils/fetch-abi")
async def fetch_abi_endpoint(request: FetchAbiRequest):
    try:
        if not Web3.is_address(request.contractAddress): 
            raise HTTPException(400, "Invalid address")
        
        addr = Web3.to_checksum_address(request.contractAddress)
        
        try:
            abi = await contract_fetcher.fetch_abi(request.chainId, addr)
        except ValueError as e:
            # If explicit error (like unverified), return 422
            raise HTTPException(422, str(e))
        except Exception as e:
            # Unexpected error
            print(f"Fetch unexpected error: {e}")
            raise HTTPException(500, f"Unexpected error: {str(e)}")
        
        if not isinstance(abi, list):
            raise HTTPException(422, "Invalid ABI format returned")
            
        funcs = contract_fetcher.extract_write_functions(abi)
        return {"success": True, "contract": addr, "functions": funcs}
    
    except HTTPException: 
        raise
    except Exception as e: 
        logger.error(f"ABI fetch error: {e}")
        raise HTTPException(500, str(e))

async def log_tx(dev_id, tx_hash, chain, to, cost):
    try:
        supabase.table("relay_logs").insert({
            "developer_id": dev_id,
            "tx_hash": tx_hash,
            "chain_id": chain,
            "to_address": to,
            "cost_native": cost,
            "status": "success",
            "created_at": datetime.now().isoformat()
        }).execute()
    except Exception as e:
        logger.error(f"Failed to log transaction {tx_hash}: {e}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 8001)))