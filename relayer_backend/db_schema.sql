-- 1. Developers / Clients Table
create table if not exists developers (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  api_key text unique not null,
  wallet_index int unique not null, -- Derivation path index
  allowed_targets jsonb default '{}'::jsonb, -- Whitelist: {"0xAddress": ["0xfunc"]}
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Relay Logs Table
create table if not exists relay_logs (
  id uuid default uuid_generate_v4() primary key,
  developer_id uuid references developers(id),
  tx_hash text not null,
  chain_id int not null,
  to_address text not null,
  gas_used int,
  cost_native text,
  status text default 'submitted',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- 3. Indexes for performance
create index if not exists idx_developers_api_key on developers(api_key);
create index if not exists idx_relay_logs_dev_id on relay_logs(developer_id);
