import bcrypt from 'bcryptjs'
import { User } from '../models/user.model.js'
import { syncAllRemindersForUser } from '../services/reminder.service.js'
import {
  hasForbiddenKeys,
  isValidMobileNumber,
  isValidTimezone,
  normalizeMobileNumber,
  validatePasswordStrength,
} from '../utils/auth.utils.js'

const BCRYPT_ROUNDS = 10
const ALLOWED_REMINDER_MINUTES = [15, 30, 60, 180, 1440]

export function getProfile(req, res) {
  res.status(200).json({ user: req.user.toSafeJSON() })
}

export async function updateProfile(req, res, next) {
  try {
    if (hasForbiddenKeys(req.body)) {
      return res.status(400).json({ message: 'Invalid request body' })
    }

    const updates = {}
    const {
      fullName,
      mobileNumber,
      profilePicture,
      timezone,
      remindersEnabled,
      reminderMinutesBefore,
      smsConsent,
    } = req.body

    if (fullName !== undefined) {
      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
        return res.status(400).json({ message: 'Full name must be between 2 and 100 characters' })
      }
      updates.fullName = fullName.trim()
    }

    if (mobileNumber !== undefined) {
      if (mobileNumber === '') {
        updates.mobileNumber = ''
      } else if (!isValidMobileNumber(mobileNumber)) {
        return res.status(400).json({ message: 'Please provide a valid mobile number (10 to 15 digits)' })
      } else {
        updates.mobileNumber = normalizeMobileNumber(mobileNumber)
      }
    }

    if (profilePicture !== undefined) {
      if (profilePicture === '') {
        updates.profilePicture = ''
      } else if (
        typeof profilePicture !== 'string' ||
        !/^https?:\/\//i.test(profilePicture.trim()) ||
        profilePicture.trim().length > 500
      ) {
        return res.status(400).json({ message: 'Profile picture must be a valid HTTP/HTTPS URL' })
      } else {
        updates.profilePicture = profilePicture.trim()
      }
    }

    if (timezone !== undefined) {
      if (!isValidTimezone(timezone)) {
        return res.status(400).json({ message: 'Invalid timezone identifier' })
      }
      updates.timezone = timezone.trim()
    }

    if (remindersEnabled !== undefined) {
      if (typeof remindersEnabled !== 'boolean') {
        return res.status(400).json({ message: 'remindersEnabled must be a boolean' })
      }
      updates.remindersEnabled = remindersEnabled
    }

    if (reminderMinutesBefore !== undefined) {
      const minutes = Number(reminderMinutesBefore)
      if (!ALLOWED_REMINDER_MINUTES.includes(minutes)) {
        return res.status(400).json({
          message: 'Reminder timing must be 15, 30, 60, 180, or 1440 minutes before due date',
        })
      }
      updates.reminderMinutesBefore = minutes
    }

    if (smsConsent !== undefined) {
      if (typeof smsConsent !== 'boolean') {
        return res.status(400).json({ message: 'smsConsent must be a boolean' })
      }
      updates.smsConsent = smsConsent
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true },
    )

    if (
      updates.remindersEnabled !== undefined ||
      updates.reminderMinutesBefore !== undefined ||
      updates.smsConsent !== undefined ||
      updates.mobileNumber !== undefined
    ) {
      await syncAllRemindersForUser(updatedUser)
    }

    res.status(200).json({
      user: updatedUser.toSafeJSON(),
      message: 'Profile updated successfully',
    })
  } catch (error) {
    next(error)
  }
}

export async function changePassword(req, res, next) {
  try {
    if (hasForbiddenKeys(req.body)) {
      return res.status(400).json({ message: 'Invalid request body' })
    }

    const { currentPassword, newPassword, confirmNewPassword } = req.body

    const user = await User.findById(req.user._id).select('+passwordHash')
    if (!user) {
      return res.status(404).json({ message: 'User account not found' })
    }

    if (user.authProvider === 'google' && !user.passwordHash) {
      return res.status(400).json({
        message: 'Google Sign-In accounts do not have a local password to change.',
      })
    }

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({ message: 'Current password is required' })
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' })
    }

    const passwordError = validatePasswordStrength(newPassword)
    if (passwordError) {
      return res.status(400).json({ message: passwordError })
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ message: 'New password and confirmation do not match' })
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from your current password' })
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
    await user.save()

    res.status(200).json({ message: 'Password changed successfully' })
  } catch (error) {
    next(error)
  }
}
