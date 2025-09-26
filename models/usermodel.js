import { Schema, model } from "mongoose";

const userschema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true, // ✅ prevents duplicate email
      trim: true,
      validate: {
        validator: function (v) {
          const regex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
          return regex.test(v);
        },
        message: (props) => `${props.value} is not a valid email!`,
      },
    },

    phone: {
      type: String,
      required: true,
      unique: true, // ✅ prevents duplicate phone
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    address: {
      type: String,
      default: "",
    },

    type: {
      type: String,
      default: "user", // could be "admin" later
    },

    token: {
      type: String,
      default: "",
    },

    isVerified: {
      type: Boolean,
      default: false, // ✅ to track OTP verification
    },

    otp: {
      type: String, // ✅ store OTP temporarily
    },

    otpExpiry: {
      type: Number, // ✅ store expiry time for OTP
    },
  },
  { timestamps: true }
);

const usermodel = model("User", userschema);
export default usermodel;
