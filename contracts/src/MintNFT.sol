// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

contract MintNFT is ERC721URIStorage {
    uint256 private _nextTokenId;

    event Minted(address indexed to, uint256 indexed tokenId, string uri);

    constructor() ERC721("CoderBel NFT", "CDBNFT") {}

    function mint(string calldata uri) external returns (uint256) {
    	uint256 tokenId = _nextTokenId++;
    	emit Minted(msg.sender, tokenId, uri);
    	_safeMint(msg.sender, tokenId);
    	_setTokenURI(tokenId, uri);
    	return tokenId;
    }
}
