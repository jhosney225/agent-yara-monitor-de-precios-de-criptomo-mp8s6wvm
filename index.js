
```javascript
import Anthropic from "@anthropic-ai/sdk";
import * as fs from "fs";
import * as path from "path";

const client = new Anthropic();

// Store for price data and alerts
const priceData = {};
const alerts = [];
const conversationHistory = [];

// Tool definitions
const tools = [
  {
    name: "check_crypto_price",
    description:
      "Check the current price of a cryptocurrency. Simulates real-time price data.",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description:
            "The cryptocurrency symbol (e.g., BTC, ETH, USDT) in uppercase",
        },
      },
      required: ["symbol"],
    },
  },
  {
    name: "set_price_alert",
    description:
      "Set a price alert for a cryptocurrency. Alerts trigger when price crosses the threshold.",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "The cryptocurrency symbol (e.g., BTC, ETH)",
        },
        threshold_price: {
          type: "number",
          description: "The price threshold for the alert",
        },
        alert_type: {
          type: "string",
          enum: ["above", "below"],
          description:
            "Alert when price goes above or below the threshold price",
        },
      },
      required: ["symbol", "threshold_price", "alert_type"],
    },
  },
  {
    name: "get_price_history",
    description:
      "Get the price history for a cryptocurrency over the last 24 hours (simulated data)",
    input_schema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "The cryptocurrency symbol",
        },
      },
      required: ["symbol"],
    },
  },
  {
    name: "list_active_alerts",
    description: "List all currently active price alerts",
    input_schema: {
      type: "object",
      properties: {},
      required: [],
    },
  },
];

// Simulated tool implementations
function checkCryptoPrice(symbol) {
  const prices = {
    BTC: 45230 + Math.random() * 500,
    ETH: 2450 + Math.random() * 100,
    XRP: 0.52 + Math.random() * 0.05,
    ADA: 0.98 + Math.random() * 0.1,
    SOL: 112 + Math.random() * 10,
    DOGE: 0.08 + Math.random() * 0.01,
    USDT: 1.0,
    BNB: 625 + Math.random() * 30,
  };

  const price = prices[symbol.toUpperCase()];
  if (!price) {
    return { error: `Unknown cryptocurrency: ${symbol}` };
  }

  priceData[symbol.toUpperCase()] = {
    price: Math.round(price * 100) / 100,
    timestamp: new Date().toISOString(),
  };

  return {
    symbol: symbol.toUpperCase(),
    price: Math.round(price * 100) / 100,
    timestamp: new Date().toISOString(),
    currency: "USD",
  };
}

function setPriceAlert(symbol, thresholdPrice, alertType) {
  const alertId = `${symbol}-${alertType}-${thresholdPrice}`;
  const alertObj = {
    id: alertId,
    symbol: symbol.toUpperCase(),
    threshold_price: thresholdPrice,
    alert_type: alertType,
    created_at: new Date().toISOString(),
    status: "active",
  };

  alerts.push(alertObj);

  // Check if current price triggers the alert
  const currentPrice = checkCryptoPrice(symbol).price;
  let triggered = false;

  if (alertType === "above" && currentPrice >= thresholdPrice) {
    triggered = true;
  } else if (alertType === "below" && currentPrice <= thresholdPrice) {
    triggered = true;
  }

  return {
    alert_id: alertId,
    message: `Alert set for ${symbol} at $${thresholdPrice} (${alertType})`,
    immediately_triggered: triggered,
    current_price: currentPrice,
  };
}

function getPriceHistory(symbol) {
  // Generate simulated price history
  const basePrice = checkCryptoPrice(symbol).price;
  const history = [];

  for (let i = 24; i >= 0; i--) {
    const variance = (Math.random() - 0.5) * basePrice * 0.05;
    history.push({
      time: `${i} hours ago`,
      price: Math.round((basePrice + variance) * 100) / 100,
    });
  }

  return {
    symbol: symbol.toUpperCase(),
    history: history,
    current_price: basePrice,
    high_24h: Math.max(...history.map((h) => h.price)),
    low_24h: Math.min(...history.map((h) => h.price)),
  };
}

function listActiveAlerts() {
  if (alerts.length === 0) {
    return {
      message: "No active alerts",
      count: 0,
      alerts: [],
    };
  }

  return {
    message: `Found ${alerts.length} active alerts`,
    count: alerts.length,
    alerts: alerts.map((a) => ({
      symbol: a.symbol,
      threshold: a.threshold_price,
      type: a.alert_type,
      created: a.created_at,
    })),
  };
}

// Process tool calls from Claude
function processToolCall(toolName, toolInput) {
  switch (toolName) {
    case "check