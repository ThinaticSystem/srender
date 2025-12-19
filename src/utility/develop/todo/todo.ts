import { throws } from "../../syntax/throws";
import { NotImplementedError } from "./not-implemented-error";

/**
 * @throws {@link NotImplementedError}
 */
export const TODO = (reason?: string): never => {
	const error = new NotImplementedError({ reason });
	return throws(error);
};
