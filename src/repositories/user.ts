import type { UserRepository } from "../domain/user/repository.js";
import type { Database } from "../prisma/db.js";
import { ConflictError } from "../shared/error.js";

export function createUserRepository(database: Database): UserRepository {
	return {
		async getByEmail(email) {
			return database.orm.public.User.where({ email }).first();
		},

		async getById(id) {
			return await database.orm.public.User.where({ id }).first();
		},

		async createUser(data) {
			try {
				return await database.orm.public.User.create(data);
			} catch (error) {
				if (
					error instanceof Error &&
					"sqlState" in error &&
					error.sqlState === "23505"
				) {
					throw new ConflictError("email");
				}
				throw error;
			}
		},
	};
}
