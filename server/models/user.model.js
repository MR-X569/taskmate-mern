import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [160, 'Email cannot exceed 160 characters'],
    },
    mobileNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: [20, 'Mobile number cannot exceed 20 characters'],
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    profilePicture: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Profile picture URL cannot exceed 500 characters'],
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
      required: true,
    },
    googleId: {
      type: String,
      default: undefined,
      sparse: true,
      unique: true,
      select: false,
    },
    timezone: {
      type: String,
      trim: true,
      default: 'UTC',
      maxlength: [64, 'Timezone cannot exceed 64 characters'],
    },
    remindersEnabled: {
      type: Boolean,
      default: false,
    },
    reminderMinutesBefore: {
      type: Number,
      enum: [15, 30, 60, 180, 1440],
      default: 60,
    },
    smsConsent: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
)

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    fullName: this.fullName,
    email: this.email,
    mobileNumber: this.mobileNumber,
    profilePicture: this.profilePicture,
    authProvider: this.authProvider,
    timezone: this.timezone,
    remindersEnabled: this.remindersEnabled,
    reminderMinutesBefore: this.reminderMinutesBefore,
    smsConsent: this.smsConsent,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  }
}

export const User = mongoose.model('User', userSchema, 'users')
