import bcrypt from 'bcrypt';

export interface PasswordHasher {
  hash(plainText: string): Promise<string>;
}

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number) {}

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.cost);
  }
}
