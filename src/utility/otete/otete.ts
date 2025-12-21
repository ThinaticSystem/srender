import { assertNever } from "../syntax/assert-never.ts";
import {
	DuplicateKeyError,
	NoSuchKeyFoundError,
	OrphanNodeIllegalOperationError,
} from "./error.ts";
import type {
	Entry,
	HandsContinueParams,
	IHand,
	IOtete,
	Key,
	ReadonlyEntry,
} from "./interface.ts";

interface OteteStatesRef {
	getReincarnationCount: () => number;
}

/**
 * @inheritdoc
 */
class Hand<gValue> implements IHand<gValue> {
	// #region States
	/**
	 * @inheritdoc
	 */
	key: Key;

	/**
	 * @inheritdoc
	 */
	value: gValue;

	#prev: null | Hand<gValue> = null;
	/**
	 * @inheritdoc
	 */
	get prev() {
		if (this.isOrphan) throw new OrphanNodeIllegalOperationError();
		return this.#prev;
	}
	set prev(value: null | Hand<gValue>) {
		this.#prev = value;
	}

	#next: null | Hand<gValue> = null;
	/**
	 * @inheritdoc
	 */
	get next() {
		if (this.isOrphan) throw new OrphanNodeIllegalOperationError();
		return this.#next;
	}
	set next(value: null | Hand<gValue>) {
		this.#next = value;
	}

	#reincarnationCountAtCreation: number;

	/**	`null` if orphan */
	#oteteStatesRef: null | Readonly<OteteStatesRef>;

	/**
	 * @inheritdoc
	 */
	get isOrphan() {
		if (!this.#oteteStatesRef) {
			return true;
		}
		if (
			this.#reincarnationCountAtCreation !==
			this.#oteteStatesRef.getReincarnationCount()
		) {
			// Otete has cleared
			this.#oteteStatesRef = null;
			return true;
		}
		return false;
	}
	// #endregion

	constructor(
		entry: ReadonlyEntry<gValue>,
		reincarnationCount: number,
		oteteStatesRef: Readonly<OteteStatesRef>,
	) {
		this.key = entry[0];
		this.value = entry[1];
		this.#reincarnationCountAtCreation = reincarnationCount;
		this.#oteteStatesRef = oteteStatesRef;
	}

	// #region Generators
	/**
	 * @inheritdoc
	 */
	*[Symbol.iterator](): IteratorObject<Hand<gValue>, null, undefined> {
		let current: null | Hand<gValue> = this;
		while (current) {
			yield current;

			current = current.next;
		}

		return null;
	}

	/**
	 * @inheritdoc
	 */
	*reversedHands(): IteratorObject<Hand<gValue>, null, undefined> {
		let current: null | Hand<gValue> = this;
		while (current) {
			yield current;

			current = current.prev;
		}

		return null;
	}
	// #endregion

	notifyDeleted() {
		this.#oteteStatesRef = null;

		// For GC
		this.#prev = null;
		this.#next = null;
	}

	// #region Transformers
	toEntry() {
		return [this.key, this.value] satisfies [Key, gValue];
	}
	// #endregion
}

/** Pure LinkedList */
interface Links<gValue> {
	head: Hand<gValue>;
	last: Hand<gValue>;
	size: number;
}

/**
 * _Index_
 *
 * Non-overridable Map
 */
class Dedicatus545<gValue> {
	#map = new Map<Key, gValue>();

	get(key: Key) {
		return this.#map.get(key);
	}

	/**
	 * @throws {@link DuplicateKeyError} if `key` already exists
	 */
	assertNewKey(key: Key) {
		if (this.#map.has(key)) {
			throw new DuplicateKeyError(key);
		}
	}

	/** If you have already called {@link assertNewKey}, call this */
	registerWithoutCheck(key: Key, value: gValue) {
		this.#map.set(key, value);
	}

	/**
	 * @throws {@link DuplicateKeyError} if `key` already exists
	 */
	register(key: Key, value: gValue) {
		this.assertNewKey(key);
		this.#map.set(key, value);
	}

	delete(key: Key) {
		this.#map.delete(key);
	}

	clear() {
		this.#map.clear();
	}
}

/**
 * {@link IOtete} implementation with LinkedList & {@link Map}
 *
 * Use {@link from} to instantiate
 */
export class Otete<gValue> implements IOtete<gValue> {
	// #region States
	#head: null | Hand<gValue> = null;
	#last: null | Hand<gValue> = null;

	#size = 0;

	/** _Index_ */
	readonly #dedicatus545: Dedicatus545<Hand<gValue>>;

	#reincarnationCount = 0;

	readonly #oteteStatesRef: Readonly<OteteStatesRef>;
	//#endregion

	/**
	 * Builds links from `values`
	 * @returns `null` if `values` is empty
	 * @throws {@link DuplicateKeyError} if `values[][key: 0]` already exists or duplicated
	 */
	static #linksOf<gValue>(
		values: Readonly<Iterable<ReadonlyEntry<gValue>>>,
		dedicatus545: Readonly<Dedicatus545<Hand<gValue>>>,
		reincarnationCount: number,
		oteteStatesRef: Readonly<OteteStatesRef>,
	): null | Links<gValue> {
		const valuesIter = values[Symbol.iterator]();

		const headIterResult = valuesIter.next();
		if (headIterResult.done)
			// Empty
			return null;

		const headEntry = headIterResult.value;
		const head = new Hand(headEntry, reincarnationCount, oteteStatesRef);
		let last: null | Hand<gValue> = null;
		try {
			dedicatus545.register(headEntry[0], head);
			let size = 1;
			last = head;

			let tailIterResult = valuesIter.next();
			while (!tailIterResult.done) {
				const entry = tailIterResult.value;
				const current = new Hand(entry, reincarnationCount, oteteStatesRef);
				dedicatus545.register(entry[0], current);
				size++;

				current.prev = last;
				last.next = current;

				last = current;
				tailIterResult = valuesIter.next();
			}

			return {
				head,
				last,
				size,
			};
		} catch (e) {
			if (!(e instanceof DuplicateKeyError)) throw e;

			// Rollback
			if (last) {
				const reversedIter = last.reversedHands();
				let reverseIterResult = reversedIter.next();
				while (!reverseIterResult.done) {
					const current = reverseIterResult.value;
					dedicatus545.delete(current.key);

					reverseIterResult = reversedIter.next();

					current.notifyDeleted();
				}
			}

			throw e;
		}
	}

	static readonly #EMPTY_ITERABLE: Readonly<Iterable<never>> = [];
	static readonly #STUB_GET_REINCARNATION_COUNT: OteteStatesRef["getReincarnationCount"] =
		() => 0;
	/**
	 * {@link Otete} constructor
	 * @param values If not provided, creates an empty {@link Otete}
	 * @throws {@link DuplicateKeyError} if `values[][key: 0]` is duplicated
	 */
	static from<gValue>(
		values: Readonly<Iterable<ReadonlyEntry<gValue>>> = Otete.#EMPTY_ITERABLE,
	): Otete<gValue> {
		const dedicatus545 = new Dedicatus545<Hand<gValue>>();
		const oteteStatesRef: OteteStatesRef = {
			getReincarnationCount: Otete.#STUB_GET_REINCARNATION_COUNT, // Lateinit
		};
		const links = Otete.#linksOf(values, dedicatus545, 0, oteteStatesRef);
		return new Otete(links, dedicatus545, oteteStatesRef);
	}

	/**
	 * @param links If `null` provided, creates an empty {@link Otete}
	 */
	private constructor(
		links: null | Readonly<Links<gValue>>,
		dedicatus545: Dedicatus545<Hand<gValue>>,
		oteteStatesRef: OteteStatesRef,
	) {
		if (links) {
			this.#head = links.head;
			this.#last = links.last;
			this.#size = links.size;
		}

		this.#dedicatus545 = dedicatus545;

		oteteStatesRef.getReincarnationCount = () => this.#reincarnationCount;
		this.#oteteStatesRef = oteteStatesRef;
	}

	// #region Generators
	/** Mutable forward hands generator */
	*#hands(): IteratorObject<
		Hand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	> {
		let current = this.#head;
		while (current) {
			const continueParams = yield current;
			const next = current.next; // NOTE: Capture next hand before "delete" action
			if (continueParams) {
				switch (continueParams.action) {
					case "update":
						this.update(current.key, continueParams.new_);
						break;
					case "delete":
						this.delete(current.key);
						// NOTE: Now "current" is destroyed by delete()
						break;
					case "addBefore":
						this.addBefore(current.key, continueParams.new_);
						break;
					case "addAfter":
						this.addAfter(current.key, continueParams.new_);
						// NOTE: Added hand will be skipped in the next iteration
						break;
					default:
						assertNever(continueParams);
				}
			}
			current = next;
		}

		return null;
	}

	/**
	 * @inheritdoc
	 */
	*[Symbol.iterator](): IteratorObject<IHand<gValue>, null, undefined> {
		yield* this.#hands();

		return null;
	}

	/** Mutable reversed hands generator */
	*#reversedHands(): IteratorObject<
		Hand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	> {
		let current = this.#last;
		while (current) {
			const continueParams = yield current;
			const prev = current.prev; // NOTE: Capture prev hand before "delete" action
			if (continueParams) {
				switch (continueParams.action) {
					case "update":
						this.update(current.key, continueParams.new_);
						break;
					case "delete":
						this.delete(current.key);
						// NOTE: Now "current" is destroyed by delete()
						break;
					case "addBefore":
						this.addBefore(current.key, continueParams.new_);
						// NOTE: Added hand will be skipped in the next iteration
						break;
					case "addAfter":
						this.addAfter(current.key, continueParams.new_);
						break;
					default:
						assertNever(continueParams);
				}
			}
			current = prev;
		}

		return null;
	}

	/**
	 * @inheritdoc
	 */
	*reversedHands(): IteratorObject<IHand<gValue>, null, undefined> {
		yield* this.#reversedHands();

		return null;
	}
	// #endregion

	// #region Accessors
	/**
	 * @inheritdoc
	 */
	get head() {
		return this.#head;
	}

	/**
	 * @inheritdoc
	 */
	get last() {
		return this.#last;
	}

	/**
	 * @inheritdoc
	 */
	get size() {
		return this.#size;
	}

	/**
	 * @inheritdoc
	 */
	get(key: Key) {
		return this.#dedicatus545.get(key) ?? null;
	}
	// #endregion

	// #region Modifiers
	// #region Adder
	/**
	 * @inheritdoc
	 */
	addHead(new_: ReadonlyEntry<gValue>) {
		const hand = new Hand(new_, this.#reincarnationCount, this.#oteteStatesRef);
		this.#dedicatus545.register(new_[0], hand);

		if (this.#head) {
			hand.next = this.#head;
			this.#head.prev = hand;
		} else {
			this.#last = hand;
		}
		this.#head = hand;

		this.#size++;
	}

	/**
	 * @inheritdoc
	 */
	safeAddBefore(beforeKey: Key, new_: ReadonlyEntry<gValue>) {
		const before = this.#dedicatus545.get(beforeKey);
		if (!before) return false;

		const hand = new Hand(new_, this.#reincarnationCount, this.#oteteStatesRef);
		this.#dedicatus545.register(new_[0], hand);

		hand.prev = before.prev;
		hand.next = before;

		const prev = before.prev;
		before.prev = hand;
		if (prev) {
			prev.next = hand;
		} else {
			this.#head = hand;
		}

		this.#size++;

		return true;
	}

	/**
	 * @inheritdoc
	 */
	addBefore(beforeKey: Key, new_: ReadonlyEntry<gValue>) {
		const result = this.safeAddBefore(beforeKey, new_);
		if (!result) {
			throw new NoSuchKeyFoundError(beforeKey);
		}
	}

	/**
	 * @inheritdoc
	 */
	safeAddAfter(afterKey: Key, new_: ReadonlyEntry<gValue>) {
		const after = this.#dedicatus545.get(afterKey);
		if (!after) return false;

		const hand = new Hand(new_, this.#reincarnationCount, this.#oteteStatesRef);
		this.#dedicatus545.register(new_[0], hand);

		hand.prev = after;
		hand.next = after.next;

		const next = after.next;
		after.next = hand;
		if (next) {
			next.prev = hand;
		} else {
			this.#last = hand;
		}

		this.#size++;

		return true;
	}

	/**
	 * @inheritdoc
	 */
	addAfter(afterKey: Key, new_: ReadonlyEntry<gValue>) {
		const result = this.safeAddAfter(afterKey, new_);
		if (!result) {
			throw new NoSuchKeyFoundError(afterKey);
		}
	}

	/**
	 * @inheritdoc
	 */
	safeAddAllAfter(
		afterKey: Key,
		news: Readonly<Iterable<ReadonlyEntry<gValue>>>,
	) {
		const after = this.#dedicatus545.get(afterKey);
		if (!after) return false;

		const pushedLinks = Otete.#linksOf(
			news,
			this.#dedicatus545,
			this.#reincarnationCount,
			this.#oteteStatesRef,
		);
		if (!pushedLinks) {
			return true;
		}

		const {
			head: pushedHead,
			last: pushedLast,
			size: pushedSize,
		} = pushedLinks;

		pushedHead.prev = after;
		if (after.next) {
			const next = after.next;
			pushedLast.next = next;
			next.prev = pushedLast;
		} else {
			this.#last = pushedLast;
		}
		after.next = pushedHead;

		this.#size += pushedSize;

		return true;
	}

	/**
	 * @inheritdoc
	 */
	addAllAfter(afterKey: Key, news: Readonly<Iterable<ReadonlyEntry<gValue>>>) {
		const result = this.safeAddAllAfter(afterKey, news);
		if (!result) {
			throw new NoSuchKeyFoundError(afterKey);
		}
	}

	/**
	 * @inheritdoc
	 */
	addLast(new_: ReadonlyEntry<gValue>) {
		const hand = new Hand(new_, this.#reincarnationCount, this.#oteteStatesRef);
		this.#dedicatus545.register(new_[0], hand);

		if (this.#last) {
			hand.prev = this.#last;
			this.#last.next = hand;
		} else {
			this.#head = hand;
		}
		this.#last = hand;

		this.#size++;
	}

	/**
	 * @inheritdoc
	 */
	addAllLast(news: Readonly<Iterable<ReadonlyEntry<gValue>>>) {
		const pushedLinks = Otete.#linksOf(
			news,
			this.#dedicatus545,
			this.#reincarnationCount,
			this.#oteteStatesRef,
		);
		if (!pushedLinks) {
			return;
		}
		const {
			head: pushedHead,
			last: pushedLast,
			size: pushedSize,
		} = pushedLinks;

		if (this.#last) {
			pushedHead.prev = this.#last;
			this.#last.next = pushedHead;
		} else {
			this.#head = pushedHead;
		}
		this.#last = pushedLast;

		this.#size += pushedSize;
	}
	// #endregion

	// #region Updater
	/**
	 * @inheritdoc
	 */
	safeUpdate(oldKey: Key, new_: ReadonlyEntry<gValue>) {
		const hand = this.#dedicatus545.get(oldKey);
		if (!hand) return false;

		const newKey = new_[0],
			newValue = new_[1];
		if (newKey !== oldKey) {
			this.#dedicatus545.assertNewKey(newKey);

			this.#dedicatus545.delete(oldKey);
			this.#dedicatus545.registerWithoutCheck(newKey, hand);

			hand.key = newKey;
		}

		hand.value = newValue;

		return true;
	}

	/**
	 * @inheritdoc
	 */
	update(oldKey: Key, new_: ReadonlyEntry<gValue>) {
		const result = this.safeUpdate(oldKey, new_);
		if (!result) {
			throw new NoSuchKeyFoundError(oldKey);
		}
	}
	// #endregion

	// #region Deleter
	/**
	 * @returns Deleted entry
	 */
	#deleteHand(hand: Hand<gValue>): Entry<gValue> {
		if (hand.prev) {
			hand.prev.next = hand.next;
		} else {
			this.#head = hand.next;
		}

		if (hand.next) {
			hand.next.prev = hand.prev;
		} else {
			this.#last = hand.prev;
		}

		hand.notifyDeleted();

		this.#dedicatus545.delete(hand.key);

		this.#size--;

		return hand.toEntry();
	}

	/**
	 * @inheritdoc
	 */
	deleteHead() {
		return this.#head ? this.#deleteHand(this.#head) : null;
	}

	/**
	 * @inheritdoc
	 */
	delete(key: Key) {
		const hand = this.#dedicatus545.get(key);
		if (!hand) return null;

		return this.#deleteHand(hand)[1];
	}

	/**
	 * @inheritdoc
	 */
	deleteLast() {
		return this.#last ? this.#deleteHand(this.#last) : null;
	}

	/**
	 * @inheritdoc
	 */
	clear() {
		if (!this.#head) return; // Empty

		this.#head = null;
		this.#last = null;

		this.#dedicatus545.clear();

		this.#size = 0;

		this.#reincarnationCount++;
	}
	// #endregion

	// #region Modifiable iterator generators
	/**
	 * @inheritdoc
	 */
	*handsWithModify(): IteratorObject<
		IHand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	> {
		yield* this.#hands();

		return null;
	}

	/**
	 * @inheritdoc
	 */
	*reversedHandsWithModify(): IteratorObject<
		IHand<gValue>,
		null,
		undefined | Readonly<HandsContinueParams<gValue>>
	> {
		yield* this.#reversedHands();

		return null;
	}
	// #endregion
	// #endregion
}
