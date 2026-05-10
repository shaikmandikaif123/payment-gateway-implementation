import express from "express";
import swaggerUi from "swagger-ui-express";
import swaggerJsDoc from "swagger-jsdoc";
import paymentRoutes from "./routes/paymentRoutes";

const app = express();
app.use(express.json());

// Setup Swagger docs
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Payment Gateway API",
      version: "1.0.0",
      description: "Payment processing system",
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Dev",
      },
    ],
  },
  apis: ["./src/routes/*.ts"],
};

const swaggerSpec = swaggerJsDoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/payments", paymentRoutes);

app.listen(3000, () => {
  console.log("Server running on port 3000");
  console.log("Swagger UI available at http://localhost:3000/api-docs");
});
