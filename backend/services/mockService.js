// Mock data for recipe (ingredients per portion)
const recipes = {
    1: { // Nasi Goreng Ayam
        menuName: "Nasi Goreng Ayam",
        ingredients: [
            { id: 101, name: "Beras", amount_per_portion: 0.1, unit: "kg" },
            { id: 102, name: "Daging Ayam", amount_per_portion: 0.15, unit: "kg" },
            { id: 103, name: "Bumbu Nasi Goreng", amount_per_portion: 0.05, unit: "kg" },
            { id: 104, name: "Telur", amount_per_portion: 1, unit: "butir" },
        ]
    },
    2: { // Mie Goreng Spesial
        menuName: "Mie Goreng Spesial",
        ingredients: [
            { id: 105, name: "Mie Telur", amount_per_portion: 0.2, unit: "kg" },
            { id: 102, name: "Daging Ayam", amount_per_portion: 0.1, unit: "kg" },
            { id: 106, name: "Sayuran Campur", amount_per_portion: 0.1, unit: "kg" },
            { id: 104, name: "Telur", amount_per_portion: 1, unit: "butir" },
        ]
    }
};

// Mock data for current available stocks in centralized warehouse
const stocks = {
    101: { name: "Beras", available: 500, unit: "kg" }, // 500kg
    102: { name: "Daging Ayam", available: 200, unit: "kg" },
    103: { name: "Bumbu Nasi Goreng", available: 50, unit: "kg" },
    104: { name: "Telur", available: 5000, unit: "butir" },
    105: { name: "Mie Telur", available: 200, unit: "kg" },
    106: { name: "Sayuran Campur", available: 100, unit: "kg" },
};

const getRecipe = (menuId) => recipes[menuId] || null;
const getAllRecipes = () => recipes;
const getStock = (ingredientId) => stocks[ingredientId] || null;
const getAllStocks = () => stocks;

/**
 * Calculates required ingredients for a given menu and portions.
 * Checks against mock stock data to determine if stock is sufficient.
 */
const calculateProductionRequirements = (menuId, portions) => {
    const recipe = getRecipe(menuId);
    if (!recipe) throw new Error("Menu not found");

    const calculation = recipe.ingredients.map(ing => {
        const requiredAmount = ing.amount_per_portion * portions;
        const currentStock = getStock(ing.id);
        const available = currentStock ? currentStock.available : 0;

        return {
            id: ing.id,
            name: ing.name,
            required: Number(requiredAmount.toFixed(2)),
            unit: ing.unit,
            available_stock: available,
            is_sufficient: available >= requiredAmount
        };
    });

    const isDeductible = calculation.every(item => item.is_sufficient);

    return {
        menuName: recipe.menuName,
        portions,
        is_sufficient_overall: isDeductible,
        materials: calculation
    };
};

module.exports = {
    getRecipe,
    getAllRecipes,
    getStock,
    getAllStocks,
    calculateProductionRequirements
};
