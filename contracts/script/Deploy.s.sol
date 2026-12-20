// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {MintNFT} from "../src/MintNFT.sol";

contract Deploy is Script {
    function run() external returns (MintNFT) {
        vm.startBroadcast();
        MintNFT nft = new MintNFT();
        vm.stopBroadcast();
        return nft;
    }
}
