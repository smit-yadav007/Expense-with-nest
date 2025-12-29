import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "../../modules/users/user.model";
import Logger from "../../common/utils/logger.util";
import dotenv from "dotenv";

dotenv.config();

const seedUsers = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI!);
    Logger.info("Connected to MongoDB");

    const seedData = [
      {
        email: "admin@company.com",
        password: "Admin@123",
        fullName: "System Administrator",
        role: "ADMIN",
        employeeId: "EMP001",
        department: "IT",
      },
      {
        email: "manager@company.com",
        password: "Manager@123",
        fullName: "Department Manager",
        role: "MANAGER",
        employeeId: "EMP002",
        department: "Operations",
      },
      {
        email: "finance@company.com",
        password: "Finance@123",
        fullName: "Finance Officer",
        role: "FINANCE",
        employeeId: "EMP003",
        department: "Finance",
      },
      {
        email: "employee@company.com",
        password: "Employee@123",
        fullName: "Regular Employee",
        role: "EMPLOYEE",
        employeeId: "EMP004",
        department: "General",
      },
    ];

    for (const userData of seedData) {
      const existingUser = await User.findOne({ email: userData.email });

      if (existingUser) {
        Logger.info(`User already exists: ${userData.email}`);
        continue;
      }

      const hashedPassword = bcrypt.hashSync(userData.password, 10);

      const user = new User({
        ...userData,
        password: hashedPassword,
        isVerified: true,
      });

      await user.save();
      Logger.info(`User created: ${userData.email}`);
    }

    Logger.info("Seeding completed successfully");
  } catch (error) {
    Logger.error("Seeding failed:", error);
  } finally {
    await mongoose.connection.close();
    Logger.info("MongoDB connection closed");
  }
};

if (require.main === module) {
  seedUsers();
}

export default seedUsers;
