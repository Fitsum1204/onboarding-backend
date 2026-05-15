import jwt from "jsonwebtoken";
import { randomBytes } from "crypto";
import { prisma } from "../config/db.js";
import crypto from "crypto";
/* 
const generateToken = (userId,role,res) => {
    const payload = {id:userId,role:role};
    const token = jwt.sign(payload,process.env.JWT_SECRET,{expiresIn:process.env.EXPIRES_IN});
    res.cookie("jwt",token,{
        httpOnly:true,
        secure:process.env.NODE_ENV !== "development",
        maxAge:1000*60*5
    })
    return token;
} */
    const generateAccessToken = (user) => {
        return jwt.sign(
          { id: user.id, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "30m" }
        );
      };

       const generateRefreshToken = async (user, req) => {
        const token = crypto.randomBytes(64).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
      
        await prisma.refreshToken.create({
          data: {
            token: hashedToken,
            userId: user.id,
            device: req?.headers?.["user-agent"] ?? null,
            ip: req?.ip ?? null,
            expiresAt,
          },
        });
       // check new device
          const existingDevice = await prisma.refreshToken.findFirst({
            where: { 
              userId: user.id, 
              device: req.headers["user-agent"] 
            }
          });

          if (!existingDevice) {
            // Trigger "New Device" Email here
            const { subject, html } = templates.loginAlert(user.name, req.headers["user-agent"], req.ip);
            sendEmail({ to: user.email, subject, html });
          }

      
        return token;
      };
      
      
      export { generateAccessToken, generateRefreshToken };