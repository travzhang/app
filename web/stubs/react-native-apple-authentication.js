/** Web stub：invertase 包无 web 入口，且缺少 AppleButton.js。 */
export const appleAuth = {
  isSupported: false,
  Scope: { EMAIL: 0, FULL_NAME: 1 },
  Operation: { LOGIN: 1 },
  Error: { CANCELED: "1001" },
  performRequest: async () => {
    throw new Error("Apple Authentication is not available");
  },
};

export const AppleButton = () => null;

export default appleAuth;
