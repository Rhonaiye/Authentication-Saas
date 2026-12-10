import bcrypt from 'bcryptjs'

const hashPlatformUserPassword = async (password: string) => {
  return await bcrypt.hash(password, 10);
}

const comparePlatformUserPassword = async (password: string, hash: string) => {
  return await bcrypt.compare(password, hash);
}

export { hashPlatformUserPassword, comparePlatformUserPassword }
