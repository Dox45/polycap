/**
 * AMM Logic for Tradeable Prediction Markets
 * Implements Constant Product Market Maker (x * y = k)
 */

export interface AmmState {
    yesReserve: number;
    noReserve: number;
    k: number;
}

export interface TradeResult {
    sharesAmount: number;
    newYesReserve: number;
    newNoReserve: number;
    yesPriceAfter: number;
    noPriceAfter: number;
    priceImpact: number;
    amountNaira?: number; // Used for sells (proceeds)
}

/**
 * Calculate the price of YES and NO shares based on reserves.
 * Prices are in the range [0, 1].
 */
export const calculatePrices = (yesReserve: number, noReserve: number) => {
    const total = yesReserve + noReserve;
    return {
        yesPrice: noReserve / total,
        noPrice: yesReserve / total,
    };
};

/**
 * Calculate YES shares received for a given ₦ amount.
 */
export const calculateBuyYes = (state: AmmState, amountNaira: number): TradeResult => {
    const { yesReserve, noReserve, k } = state;
    const { yesPrice: oldYesPrice } = calculatePrices(yesReserve, noReserve);

    const newNoReserve = noReserve + amountNaira;
    const newYesReserve = k / newNoReserve;
    const sharesReceived = yesReserve - newYesReserve;

    const { yesPrice: newYesPrice, noPrice: newNoPrice } = calculatePrices(newYesReserve, newNoReserve);
    const priceImpact = Math.abs(newYesPrice - oldYesPrice) / oldYesPrice;

    return {
        sharesAmount: sharesReceived,
        newYesReserve,
        newNoReserve,
        yesPriceAfter: newYesPrice,
        noPriceAfter: newNoPrice,
        priceImpact,
    };
};

/**
 * Calculate NO shares received for a given ₦ amount.
 */
export const calculateBuyNo = (state: AmmState, amountNaira: number): TradeResult => {
    const { yesReserve, noReserve, k } = state;
    const { yesPrice: oldYesPrice } = calculatePrices(yesReserve, noReserve);

    const newYesReserve = yesReserve + amountNaira;
    const newNoReserve = k / newYesReserve;
    const sharesReceived = noReserve - newNoReserve;

    const { yesPrice: newYesPrice, noPrice: newNoPrice } = calculatePrices(newYesReserve, newNoReserve);
    const priceImpact = Math.abs(newYesPrice - oldYesPrice) / oldYesPrice;

    return {
        sharesAmount: sharesReceived,
        newYesReserve,
        newNoReserve,
        yesPriceAfter: newYesPrice,
        noPriceAfter: newNoPrice,
        priceImpact,
    };
};

/**
 * Calculate ₦ proceeds for selling YES shares.
 */
export const calculateSellYes = (state: AmmState, sharesAmount: number): TradeResult => {
    const { yesReserve, noReserve, k } = state;
    const { yesPrice: oldYesPrice } = calculatePrices(yesReserve, noReserve);

    const newYesReserve = yesReserve + sharesAmount;
    const newNoReserve = k / newYesReserve;
    const proceeds = noReserve - newNoReserve;

    const { yesPrice: newYesPrice, noPrice: newNoPrice } = calculatePrices(newYesReserve, newNoReserve);
    const priceImpact = Math.abs(newYesPrice - oldYesPrice) / oldYesPrice;

    return {
        sharesAmount,
        newYesReserve,
        newNoReserve,
        yesPriceAfter: newYesPrice,
        noPriceAfter: newNoPrice,
        priceImpact,
        amountNaira: proceeds,
    };
};

/**
 * Calculate ₦ proceeds for selling NO shares.
 */
export const calculateSellNo = (state: AmmState, sharesAmount: number): TradeResult => {
    const { yesReserve, noReserve, k } = state;
    const { yesPrice: oldYesPrice } = calculatePrices(yesReserve, noReserve);

    const newNoReserve = noReserve + sharesAmount;
    const newYesReserve = k / newNoReserve;
    const proceeds = yesReserve - newYesReserve;

    const { yesPrice: newYesPrice, noPrice: newNoPrice } = calculatePrices(newYesReserve, newNoReserve);
    const priceImpact = Math.abs(newYesPrice - oldYesPrice) / oldYesPrice;

    return {
        sharesAmount,
        newYesReserve,
        newNoReserve,
        yesPriceAfter: newYesPrice,
        noPriceAfter: newNoPrice,
        priceImpact,
        amountNaira: proceeds,
    };
};
