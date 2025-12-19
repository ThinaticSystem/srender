export interface NotImplementedErrorParams {
	reason?: string;
}

export class NotImplementedError extends Error {
	static readonly #COMMON_MESSAGE = "Not implemented";

	constructor({ reason }: Readonly<NotImplementedErrorParams>) {
		const message =
			reason !== undefined
				? `${NotImplementedError.#COMMON_MESSAGE}: ${reason}`
				: NotImplementedError.#COMMON_MESSAGE;
		super(message);
	}
}
