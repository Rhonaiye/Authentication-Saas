import { PasswordPolicy } from '../types';

export interface PasswordValidationResult {
  isValid: boolean;
  strength: number; // 0-100
  errors: string[];
  suggestions: string[];
}

export const validatePassword = (
  password: string,
  policy: PasswordPolicy
): PasswordValidationResult => {
  const errors: string[] = [];
  const suggestions: string[] = [];
  let strength = 0;

  // Check minimum length
  if (password.length < policy.min_length) {
    errors.push(
      `Password must be at least ${policy.min_length} characters long`
    );
  } else {
    strength += 20;
  }

  // Check for numbers
  if (policy.require_numbers && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  } else if (/\d/.test(password)) {
    strength += 20;
  }

  // Check for uppercase
  if (policy.require_uppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else if (/[A-Z]/.test(password)) {
    strength += 15;
  }

  // Check for lowercase
  if (policy.require_lowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else if (/[a-z]/.test(password)) {
    strength += 15;
  }

  // Check for symbols
  if (policy.require_symbols && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push(
      'Password must contain at least one special character (!@#$%^&*)'
    );
  } else if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    strength += 30;
  }

  // Check for common patterns
  if (/(.)\1{2,}/.test(password)) {
    suggestions.push('Avoid repeating characters');
    strength -= 10;
  }

  if (/^[a-z]+[0-9]+$|^[0-9]+[a-z]+$/.test(password.toLowerCase())) {
    suggestions.push('Mix character types throughout the password');
  }

  strength = Math.min(100, Math.max(0, strength));

  return {
    isValid: errors.length === 0,
    strength,
    errors,
    suggestions,
  };
};

export const getPasswordStrengthLabel = (strength: number): string => {
  if (strength < 25) return 'Weak';
  if (strength < 50) return 'Fair';
  if (strength < 75) return 'Good';
  return 'Strong';
};
