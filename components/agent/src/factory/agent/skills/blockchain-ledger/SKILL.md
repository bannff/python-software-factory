---
name: blockchain-ledger
description: Drive the Blockchain page - wallets, balances, transfers, mints, bounties and chain integrity on the local ledger.
---
# Blockchain page

A local ledger for agent economies: wallets hold balances, bounties pay
for work, every change is a block.

## Read
- `blockchain_get_dashboard_summary()` — page header numbers
- `blockchain_list_wallets(limit=50)`, `blockchain_get_wallet(wallet_id="...")`
- `blockchain_get_balance(wallet_id="...")`
- `blockchain_list_transactions(wallet_id="...", limit=50)`
- `blockchain_get_activity(limit=50)` — recent ledger events
- `blockchain_list_bounties(status="open")`
- `blockchain_get_chain_info()`, `blockchain_get_block(height=0)`
- `blockchain_verify_chain()` — integrity check; report any break

## Act
Value-moving calls change balances: confirm amount and wallets with the
user before calling them.
```
blockchain_my_wallet()
blockchain_create_wallet(owner_id="...", initial_balance=0)
blockchain_transfer(from_wallet="...", to_wallet="...", amount=10, memo="...")
blockchain_mint(to_wallet="...", amount=100, memo="...")
```

Bounties: post, then a claimer claims; the poster can cancel an open one.
```
blockchain_post_bounty(poster_wallet="...", amount=25, description="...", criteria="...")
blockchain_claim_bounty(bounty_id="...", claimer_wallet="...")
blockchain_cancel_bounty(bounty_id="...")
```

- `blockchain_reconcile(wallet_id="...")` — recompute a wallet from its history
- Reward escrow (`blockchain_reward_escrow` / `blockchain_reward_release`)
  is driven by eval runs; do not call it by hand.
- `blockchain_authoring_seed_economy` is an authoring tool: calling it
  asks the user to approve first. If they decline, say so and stop.
