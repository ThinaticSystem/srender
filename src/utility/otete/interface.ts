import type {
	DuplicateKeyError,
	NoSuchKeyFoundError,
	OrphanNodeIllegalOperationError,
} from "./error.ts";

export type Key = string;

// #region Entry
export type Entry<gValue> = [key: Key, value: gValue];

/**
 * @inheritdoc
 */
export type ReadonlyEntry<gValue> = Readonly<Entry<gValue>>;
// #endregion

/** Node of {@link IOtete} */
export interface IHand<out gValue> {
	// #region States
	readonly key: Key;
	readonly value: gValue;

	/**
	 * @throws {@link OrphanNodeIllegalOperationError} if this hand is orphan
	 */
	get prev(): null | IHand<gValue>;
	/**
	 * @throws {@link OrphanNodeIllegalOperationError} if this hand is orphan
	 */
	get next(): null | IHand<gValue>;

	readonly isOrphan: boolean;
	// #endregion

	// #region Generators
	/** Generates forward hands iterator */
	[Symbol.iterator](): IteratorObject<IHand<gValue>, null, undefined>;

	/** Generates reversed hdans iterator */
	reversedHands: () => IteratorObject<IHand<gValue>, null, undefined>;
	// #endregion

	// #region Transformers
	toEntry: () => Entry<gValue>;
	// #endregion
}

// #region Otete
export interface IReadonlyOtete<out gValue> extends Iterable<IHand<gValue>> {
	// #region Generators
	/** Returns an iterator for hands in forward order */
	[Symbol.iterator]: () => IteratorObject<IHand<gValue>, null, undefined>;

	/** Returns an iterator for hands in reversed order */
	reversedHands: () => IteratorObject<IHand<gValue>, null, undefined>;
	// #endregion

	// #region Accessors
	readonly head: null | IHand<gValue>;

	readonly last: null | IHand<gValue>;

	readonly size: number;

	get: (key: Key) => null | IHand<gValue>;
	// #endregion
}

export interface HandsContinueParamsUpdate<gValue> {
	action: "update";
	new_: ReadonlyEntry<gValue>;
}
export interface HandsContinueParamsDelete {
	action: "delete";
}
export interface HandsContinueParamsAddBefore<gValue> {
	action: "addBefore";
	new_: ReadonlyEntry<gValue>;
}
export interface HandsContinueParamsAddAfter<gValue> {
	action: "addAfter";
	new_: ReadonlyEntry<gValue>;
}
/** {@link Iterator.next} method options for the {@link IOtete} modifiable iterators */
export type HandsContinueParams<gValue> =
	| HandsContinueParamsUpdate<gValue>
	| HandsContinueParamsDelete
	| HandsContinueParamsAddBefore<gValue>
	| HandsContinueParamsAddAfter<gValue>;

/**
 * @inheritdoc
 */
export interface IOtete<gValue> extends IReadonlyOtete<gValue> {
	// #region Adder
	/**
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	addHead: (new_: ReadonlyEntry<gValue>) => void;

	/**
	 * If no such `afterKey` is found, no addition is done
	 * @returns `false` if no such `beforeKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	safeAddBefore: (beforeKey: Key, new_: ReadonlyEntry<gValue>) => boolean;

	/**
	 * If no such `beforeKey` is found, no addition is done
	 * @throws {@link NoSuchKeyFoundError} if no such `beforeKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	addBefore: (before: Key, new_: ReadonlyEntry<gValue>) => void;

	/**
	 * If no such `afterKey` is found, no addition is done
	 * @returns `false` if no such `afterKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	safeAddAfter: (afterKey: Key, new_: ReadonlyEntry<gValue>) => boolean;

	/**
	 * If no such `afterKey` is found, no addition is done
	 * @throws {@link NoSuchKeyFoundError} if no such `afterKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	addAfter: (afterKey: Key, new_: ReadonlyEntry<gValue>) => void;

	/**
	 * If no such `afterKey` is found, no addition is done
	 * @returns `false` if no such `afterKey` is found
	 * @throws {@link DuplicateKeyError} if `news[][key: 0]` already exists or duplicated
	 */
	safeAddAllAfter: (
		afterKey: Key,
		news: Readonly<Iterable<ReadonlyEntry<gValue>>>,
	) => boolean;

	/**
	 * If no such `afterKey` is found, no addition is done
	 * @throws {@link NoSuchKeyFoundError} if no such `afterKey` is found
	 * @throws {@link DuplicateKeyError} if `news[][key: 0]` already exists or duplicated
	 */
	addAllAfter: (
		afterKey: Key,
		news: Readonly<Iterable<ReadonlyEntry<gValue>>>,
	) => void;

	/**
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	addLast: (new_: ReadonlyEntry<gValue>) => void;

	/**
	 * @throws {@link DuplicateKeyError} if `news[][key: 0]` already exists or duplicated
	 */
	addAllLast: (news: Readonly<Iterable<ReadonlyEntry<gValue>>>) => void;
	// #endregion

	// #region Updater
	/**
	 * Updates the value paired with `oldKey`, and updates the key
	 *
	 * If no such `oldKey` is found, no update is done
	 * @returns `false` if no such `oldKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	safeUpdate: (oldKey: Key, new_: ReadonlyEntry<gValue>) => boolean;

	/**
	 * Updates the value paired with `oldKey`, and updates the key
	 *
	 * If no such `oldKey` is found, no update is done
	 * @throws {@link NoSuchKeyFoundError} if no such `oldKey` is found
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	update: (oldKey: Key, new_: ReadonlyEntry<gValue>) => void;
	// #endregion

	// #region Deleter
	/**
	 * @returns <br>
	 *          - {@link Entry}: Deleted entry
	 *          - `null`: If no such `key` is found
	 */
	deleteHead: () => null | Entry<gValue>;

	/**
	 * @returns <br>
	 *          - {@link gValue}: Deleted value
	 *          - `null`: If no such `key` is found
	 */
	delete: (key: Key) => null | gValue;

	/**
	 * @returns <br>
	 *          - {@link Entry}: Deleted entry
	 *          - `null`: If no such `key` is found
	 */
	deleteLast: () => null | Entry<gValue>;

	clear: () => void;
	// #endregion

	/**
	 * Generates forward hands iterator (w/ modify)
	 *
	 * Added hand will be skipped in the next iteration
	 */
	handsWithModify: () => IteratorObject<
		IHand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	>;

	/**
	 * Generates reversed hands iterator (w/ modify)
	 *
	 * Added hand will be skipped in the next iteration
	 * @throws {@link DuplicateKeyError} if `new_[key: 0]` already exists
	 */
	reversedHandsWithModify: () => IteratorObject<
		IHand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	>;
}
// #endregion
