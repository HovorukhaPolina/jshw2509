import type { RequestHandler } from "express";
import { UnauthorizedError } from "../../shared/error.js";
import type { TokenService } from "../../services/auth/auth.types.js";
import { readAccessToken } from "../cookies/auth-cookies.js";

export function createRequireAuth(tokens: TokenService): RequestHandler {
	return (req, res, next) => {
		const token = readAccessToken(req);
		if (typeof token !== "string") {
			next(new UnauthorizedError("user"));
			return;
		}
		try {
			res.locals.userId = tokens.verifyAccess(token);
			next();
		} catch {
			next(new UnauthorizedError("user"));
		}
	};
}
