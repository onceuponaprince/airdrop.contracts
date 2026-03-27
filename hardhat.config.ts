import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import "@nomicfoundation/hardhat-verify";
import "hardhat-contract-sizer";
import * as dotenv from "dotenv";

dotenv.config();

const DEPLOYER_KEY = process.env.DEPLOYER_PRIVATE_KEY || "0x" + "0".repeat(64);

const config: HardhatUserConfig = {
    solidity: {
        compilers: [
            {
                version: "0.8.24",
                settings: {
                    optimizer: { enabled: true, runs: 200 },
                    evmVersion: "cancun", // Avalanche + Base both support Cancun
                },
            },
        ],
    },

    networks: {
        // ═══ TESTNETS ═══
        fuji: {
            url: process.env.FUJI_RPC || "https://api.avax-test.network/ext/bc/C/rpc",
            accounts: [DEPLOYER_KEY],
            chainId: 43113,
        },
        baseSepolia: {
            url: process.env.BASE_SEPOLIA_RPC || "https://sepolia.base.org",
            accounts: [DEPLOYER_KEY],
            chainId: 84532,
        },

        // ═══ MAINNETS (for later) ═══
        avalanche: {
            url: process.env.AVAX_RPC || "https://api.avax.network/ext/bc/C/rpc",
            accounts: [DEPLOYER_KEY],
            chainId: 43114,
        },
        base: {
            url: process.env.BASE_RPC || "https://mainnet.base.org",
            accounts: [DEPLOYER_KEY],
            chainId: 8453,
        },

        // ═══ LOCAL ═══
        hardhat: {
            chainId: 31337,
            accounts: {
                mnemonic: "test test test test test test test test test test test junk",
                accountsBalance: "10000000000000000000000000",
            },
        },
    },

    etherscan: {
        apiKey: {
            fuji: process.env.SNOWTRACE_API_KEY || "snowtrace",
            avalanche: process.env.SNOWTRACE_API_KEY || "snowtrace",
            baseSepolia: process.env.BASESCAN_API_KEY || "",
            base: process.env.BASESCAN_API_KEY || "",
        },
        customChains: [
            {
                network: "fuji",
                chainId: 43113,
                urls: {
                    apiURL: "https://api.routescan.io/v2/network/testnet/evm/43113/etherscan",
                    browserURL: "https://testnet.snowtrace.io",
                },
            },
            {
                network: "baseSepolia",
                chainId: 84532,
                urls: {
                    apiURL: "https://api-sepolia.basescan.org/api",
                    browserURL: "https://sepolia.basescan.org",
                },
            },
        ],
    },

    contractSizer: {
        alphaSort: true,
        runOnCompile: false,
        strict: true,
    },
};

export default config;
