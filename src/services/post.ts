import type { CategoryRepository } from "../domain/category/repository.js";
import type { PostRepository } from "../domain/post/repository.js";
import { ConflictError, NotFoundError } from "../shared/error.js";
import type { CreatePostInput, PostService } from "./post/post.types.js";

export function createPostService(
	repository: PostRepository,
	categoryRepository: CategoryRepository,
): PostService {
	return {
		getPosts(category?: string, categoryId?: number, take?: number) {
			return repository.getAll(categoryId, take);
		},

		async getPostById(id: number) {
			const post = await repository.getById(id);
			if (!post) throw new NotFoundError("post");
			return post;
		},

		async createPost(input: CreatePostInput) {
			const name = input.name.trim();
			const category = await categoryRepository.getById(input.categoryId);

			if (!category) {
				throw new NotFoundError("category");
			}

			const duplicate = await repository.findByName(name);

			if (duplicate) {
				throw new ConflictError("post");
			}

			return repository.createPost({
				name,
				content: input.content.trim(),
				authorId: input.authorId,
				categoryId: input.categoryId,
			});
		},
	};
}
