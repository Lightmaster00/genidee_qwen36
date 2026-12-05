import { NextRequest, NextResponse } from 'next/server';
import { getUserByEmail, verifyPasswordFn } from '@/lib/database';
import { generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email et mot de passe sont requis' },
        { status: 400 }
      );
    }

    const user = getUserByEmail(email);
    if (!user || !verifyPasswordFn(password, user.password_hash)) {
      return NextResponse.json(
        { error: 'Identifiants invalides' },
        { status: 401 }
      );
    }

    const token = generateToken(user.id, user.email);

    return NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, isPremium: user.is_premium === 1 },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500 }
    );
  }
}
