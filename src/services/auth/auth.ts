import type { AuthService, AuthServiceDeps } from "./auth.types.js";
import {
	ConflictError,
	InvalidDataError,
	NotFoundError,
	UnauthorizedError,
} from "../../shared/error.js";

export function createAuthService({
	users,
	sessions,
	passwords,
	tokens,
	refreshTtlMs,
}: AuthServiceDeps): AuthService {
	return {
		async register(input) {
			const email = input.email.trim().toLowerCase();
			const existingUser = await users.getByEmail(email);
			if (existingUser) {
				throw new ConflictError("email");
			}

			const passwordHash = await passwords.hash(input.password);
			const user = await users.createUser({ email, passwordHash });
			return { id: user.id, email: user.email };
		},

		async login(input) {
			const email = input.email.trim().toLowerCase();
			const user = await users.getByEmail(email);
			if (
				!user ||
				!(await passwords.verify(user.passwordHash, input.password))
			) {
				throw new InvalidDataError("user");
			}

			const refreshToken = tokens.signRefresh(user.id);
			await sessions.create({
				userId: user.id,
				tokenHash: tokens.hash(refreshToken),
				expiresAt: new Date(Date.now() + refreshTtlMs),
			});

			return {
				user: { id: user.id, email: user.email },
				accessToken: tokens.signAccess(user.id),
				refreshToken,
			};
		},

		async refresh(refreshToken) {
			const userId = tokens.verifyRefresh(refreshToken);
			const oldHash = tokens.hash(refreshToken);
			const session = await sessions.getByHash(oldHash);
			if (
				!session ||
				session.userId !== userId ||
				session.expiresAt <= new Date()
			) {
				throw new UnauthorizedError("user");
			}

			const user = await users.getById(userId);
			if (!user) {
				throw new UnauthorizedError("user");
			}

			const newRefreshToken = tokens.signRefresh(userId);
			const rotated = await sessions.rotate(
				oldHash,
				tokens.hash(newRefreshToken),
				new Date(Date.now() + refreshTtlMs),
			);
			if (!rotated) {
				throw new UnauthorizedError("user");
			}

			return {
				accessToken: tokens.signAccess(user.id),
				refreshToken: newRefreshToken,
			};
		},

		async logout(refreshToken) {
			if (refreshToken) {
				await sessions.deleteByHash(tokens.hash(refreshToken));
			}
		},

		async me(userId) {
			const user = await users.getById(userId);
			if (!user) throw new NotFoundError("user");
			return { id: user.id, email: user.email };
		},
	};
}
