export class UnexpectedValueError extends Error {
	constructor(value: unknown) {
		super(`Expected never, but revceived value`);
		console.error("Received value:", value);
	}
}

/**
 * @throws {@link UnexpectedValueError} always
 */
export const assertNever = (value: never): never => {
	throw new UnexpectedValueError(value);
};
