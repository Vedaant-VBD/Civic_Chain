import bcrypt from "bcrypt";
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address."]
    },
    password: { type: String, select: false },
    googleId: { type: String, unique: true, sparse: true },
    provider: { type: String, enum: ["local", "google"], default: "local" },
    role: { type: String, enum: ["user", "admin", "authority"], default: "user" },
    authorityType: { type: String, enum: ["government", "rwa", "other", null], default: null },
    department: {
      type: String,
      enum: ["garbage", "pothole", "traffic", "streetlight", "water", "pollution", "all", null],
      default: null
    },
    city: { type: String, trim: true, maxlength: 80, default: "" },
    ward: { type: String, trim: true, maxlength: 60, default: "" },
    jurisdiction: { type: String, trim: true, maxlength: 140, default: "" },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    serviceRadiusKm: { type: Number, default: 10, min: 0.5, max: 100 },
    profileImage: { type: String, default: null },
    points: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true, versionKey: false, bufferCommands: false }
);

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password") || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function toSafeObject() {
  const user = this.toObject();
  delete user.password;
  return user;
};

export default mongoose.model("User", userSchema);
