import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";

config();

const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    log: process.env.NODE_ENV === "development" ? ["query", "info", "warn", "error"] : ["error"],
});

const connectDb = async () => {
    try {

        await prisma.$connect();

        console.log("Connected to the database");

    } catch (error) {

        console.log(error);

        process.exit(1);

    }

};

const disconnectDb = async () => {

    try {

        await prisma.$disconnect();

        console.log("Disconnected from the database");

    } catch (error) {

        console.log(error);

        process.exit(1);

    }

};

export {prisma, connectDb, disconnectDb };