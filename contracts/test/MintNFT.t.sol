// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MintNFT} from "../src/MintNFT.sol";

contract MintNFTTest is Test {
    MintNFT nft;
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    function setUp() public {
        nft = new MintNFT();
    }

    function test_MintAssignsOwnerAndURI() public {
        vm.prank(alice);
        uint256 id = nft.mint("ipfs://example-cid");

        assertEq(id, 0);
        assertEq(nft.ownerOf(0), alice);
        assertEq(nft.tokenURI(0), "ipfs://example-cid");
    }

    function test_TokenIdsIncrement() public {
        vm.prank(alice);
        uint256 first = nft.mint("ipfs://a");
        vm.prank(bob);
        uint256 second = nft.mint("ipfs://b");

        assertEq(first, 0);
        assertEq(second, 1);
        assertEq(nft.ownerOf(1), bob);
    }

    function test_EmitsMintedEvent() public {
        vm.expectEmit(true, true, false, true);
        emit MintNFT.Minted(alice, 0, "ipfs://a");

        vm.prank(alice);
        nft.mint("ipfs://a");
    }
}
