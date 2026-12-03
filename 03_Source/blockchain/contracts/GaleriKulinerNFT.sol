// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title GaleriKulinerNFT
 * @notice Smart Contract ERC-721 untuk kurasi & pencatatan edisi karya budaya Kuliner Kalimantan Timur.
 * @dev Menggunakan ERC721URIStorage dan AccessControl (CURATOR_ROLE). tokenURI dibekukan saat mint.
 */
contract GaleriKulinerNFT is ERC721URIStorage, AccessControl {
    bytes32 public constant CURATOR_ROLE = keccak256("CURATOR_ROLE");

    struct CulinaryWork {
        string workId;
        string dishCategory;
        address creator;
        string tokenURI;
        uint256 mintedAt;
        bool exists;
    }

    uint256 private _nextTokenId = 1;

    mapping(bytes32 => bool) public publishedWorkIds;
    mapping(bytes32 => uint256) public workIdToTokenId;
    mapping(uint256 => CulinaryWork) public works;

    error ZeroAddressNotAllowed();
    error EmptyParameterNotAllowed(string paramName);
    error WorkIdAlreadyPublished(string workId);
    error TokenDoesNotExist(uint256 tokenId);

    event WorkPublished(
        uint256 indexed tokenId,
        string workId,
        string dishCategory,
        address indexed creator,
        address indexed owner,
        string tokenURI
    );

    constructor(address adminAddress) ERC721("Galeri Kuliner Kaltim NFT", "GKKNFT") {
        if (adminAddress == address(0)) revert ZeroAddressNotAllowed();
        _grantRole(DEFAULT_ADMIN_ROLE, adminAddress);
        _grantRole(CURATOR_ROLE, adminAddress);
    }

    /**
     * @notice Mencetak edisi NFT karya kuliner baru oleh akun berwenang CURATOR_ROLE.
     * @dev tokenURI hanya diset sekali saat mint dan tidak dapat diubah setelahnya.
     */
    function mintWork(
        address to,
        address creator,
        string calldata workId,
        string calldata dishCategory,
        string calldata uri
    ) external onlyRole(CURATOR_ROLE) returns (uint256) {
        if (to == address(0) || creator == address(0)) revert ZeroAddressNotAllowed();
        if (bytes(workId).length == 0) revert EmptyParameterNotAllowed("workId");
        if (bytes(dishCategory).length == 0) revert EmptyParameterNotAllowed("dishCategory");
        if (bytes(uri).length == 0) revert EmptyParameterNotAllowed("uri");

        bytes32 workKey = keccak256(bytes(workId));
        if (publishedWorkIds[workKey]) revert WorkIdAlreadyPublished(workId);

        uint256 tokenId = _nextTokenId;
        _nextTokenId += 1;

        publishedWorkIds[workKey] = true;
        workIdToTokenId[workKey] = tokenId;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        works[tokenId] = CulinaryWork({
            workId: workId,
            dishCategory: dishCategory,
            creator: creator,
            tokenURI: uri,
            mintedAt: block.timestamp,
            exists: true
        });

        emit WorkPublished(tokenId, workId, dishCategory, creator, to, uri);
        return tokenId;
    }

    function getWorkByTokenId(uint256 tokenId) external view returns (CulinaryWork memory) {
        if (!works[tokenId].exists) revert TokenDoesNotExist(tokenId);
        return works[tokenId];
    }

    function isWorkPublished(string calldata workId) external view returns (bool) {
        return publishedWorkIds[keccak256(bytes(workId))];
    }

    function totalMinted() external view returns (uint256) {
        return _nextTokenId - 1;
    }

    function grantCurator(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (account == address(0)) revert ZeroAddressNotAllowed();
        _grantRole(CURATOR_ROLE, account);
    }

    function revokeCurator(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _revokeRole(CURATOR_ROLE, account);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
