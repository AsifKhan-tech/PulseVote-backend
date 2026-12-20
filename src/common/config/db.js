import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const URI = process.env.MONGODB_URI.trim();
    if (!URI) {
      throw new Error("MONGODB_URI is missing. Set it in your .env file");
    }
    const dbConnection = await mongoose.connect(URI);

    console.log(
      "Database has been connected with host:",
      dbConnection.connection.host,
    );
  } catch (error) {
    console.error("Failed to connect with database: ", error);
    throw error;
  }
};

export default connectDB;

/**
 * throw: keyword propogate error to the next calling function
 */
