'use client';

import { useState, useCallback } from 'react';

export interface PasswordValidationResult {
  isValid: boolean;
  strength: number;
  errors: string[];
  suggestions: string[];
}

interface PasswordPolicy {
  min_length: number;
  require_numbers: boolean;
  require_uppercase?: boolean;
  require_lowercase?: boolean;
  require_symbols: boolean;
}

const defaultPolicy: PasswordPolicy = {
  min_length: 8,
  require_numbers: true,
  require_uppercase: true,
  require_lowercase: true,
  require_symbols: true,
};

export const usePasswordValidation = (policy: PasswordPolicy = defaultPolicy) => {
  const [password, setPassword] = useState('');
  const [validation, setValidation] = useState<PasswordValidationResult>({
    isValid: false,
    strength: 0,
    errors: [],
    suggestions: [],
  });

  const validatePassword = useCallback(
    (pwd: string) => {
      const errors: string[] = [];
      const suggestions: string[] = [];
      let strength = 0;

      // Check minimum length
      if (pwd.length < policy.min_length) {
        errors.push(
          `Password must be at least ${policy.min_length} characters long`
        );
      } else {
        strength += 20;
      }

      // Check for numbers
      if (policy.require_numbers && !/\d/.test(pwd)) {
        errors.push('Password must contain at least one number');
      } else if (/\d/.test(pwd)) {
        strength += 20;
      }

      // Check for uppercase
      if (policy.require_uppercase && !/[A-Z]/.test(pwd)) {
        errors.push('Password must contain at least one uppercase letter');
      } else if (/[A-Z]/.test(pwd)) {
        strength += 15;
      }

      // Check for lowercase
      if (policy.require_lowercase && !/[a-z]/.test(pwd)) {
        errors.push('Password must contain at least one lowercase letter');
      } else if (/[a-z]/.test(pwd)) {
        strength += 15;
      }

      // Check for symbols
      if (
        policy.require_symbols &&
        !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)
      ) {
        errors.push(
          'Password must contain at least one special character (!@#$%^&*)'
        );
      } else if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)) {
        strength += 30;
      }

      // Check for common patterns
      if (/(.)\1{2,}/.test(pwd)) {
        suggestions.push('Avoid repeating characters');
        strength -= 10;
      }

      if (/^[a-z]+[0-9]+$|^[0-9]+[a-z]+$/.test(pwd.toLowerCase())) {
        suggestions.push('Mix character types throughout the password');
      }

      strength = Math.min(100, Math.max(0, strength));

      return {
        isValid: errors.length === 0,
        strength,
        errors,
        suggestions,
      };
    },
    [policy]
  );

  const handlePasswordChange = (newPassword: string) => {
    setPassword(newPassword);
    setValidation(validatePassword(newPassword));
  };

  return {
    password,
    setPassword: handlePasswordChange,
    validation,
    getPasswordStrengthLabel: (strength: number) => {
      if (strength < 25) return 'Weak';
      if (strength < 50) return 'Fair';
      if (strength < 75) return 'Good';
      return 'Strong';
    },
  };
};
