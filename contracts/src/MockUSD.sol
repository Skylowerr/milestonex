// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @title MockUSD — TESTNET-ONLY stablecoin with a public faucet and EIP-2612 permit.
/// @notice Clearly fake money for the demo. Permit lets a backer fund in ONE transaction
///         (no separate approve), which also avoids back-to-back txs from the same account
///         (Monad reserve-balance rule: a 2nd tx within ~3 blocks may be excluded).
contract MockUSD is ERC20, ERC20Permit {
    uint256 public constant FAUCET_AMOUNT = 1_000e6;

    constructor() ERC20("Mock USD (testnet)", "mUSD") ERC20Permit("Mock USD (testnet)") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function faucet() external {
        _mint(msg.sender, FAUCET_AMOUNT);
    }
}
