import type { Key } from "./interface.ts";

export class OteteError extends Error {}

export class OrphanNodeIllegalOperationError extends OteteError {
	constructor() {
		super("Illegal operation on an orphan hand");
	}
}

export class NoSuchKeyFoundError extends OteteError {
	constructor(key: Key) {
		super(`No such key found (key: ${key})`);
	}
}

export class DuplicateKeyError extends OteteError {
	constructor(key: Key) {
		super(`Key already exists (key: ${key})`);
	}
}
