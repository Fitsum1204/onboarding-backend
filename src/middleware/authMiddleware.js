import jwt from "jsonwebtoken";
import {prisma} from "../config/db.js";


const authMiddleware = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies?.jwt) {
        token = req.cookies.jwt;
    }

   if(!token) return res.status(401).json({ message: "1. No token provided" });
    try {
        const decoded =jwt.verify(token,process.env.JWT_SECRET);
        const user = await prisma.user.findUnique({
            where:{id:decoded.id},
        })
        if(!user) return res.status(401).json({ message: "2. Invalid token" });
        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({ message: "3. Invalid token" });
        
    }
   
}



const adminMiddleware = async (req, res, next) => {
    if(req.user.role !== "ADMIN") return res.status(403).json({ message: "Forbidden" });
    next();
}

export { authMiddleware, adminMiddleware };