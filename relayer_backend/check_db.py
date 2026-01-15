import asyncio
import httpx
import socket

async def test_connection():
    url = "https://api.basescan.org/api?module=contract&action=getabi&address=0x1234567890123456789012345678901234567890"
    print(f"1. Testing URL: {url}")
    
    # Test 1: Low level socket
    try:
        host = "api.basescan.org"
        ip = socket.gethostbyname(host)
        print(f"✅ DNS Resolution: {host} -> {ip}")
    except Exception as e:
        print(f"❌ DNS Failed: {e}")
        return

    # Test 2: HTTPX
    try:
        async with httpx.AsyncClient() as client:
            print("2. Attempting HTTP Request...")
            resp = await client.get(url, timeout=10.0)
            print(f"✅ Status Code: {resp.status_code}")
            print(f"✅ Response preview: {resp.text[:50]}...")
    except Exception as e:
        print(f"❌ HTTPX Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_connection())