const node_env = globalThis.process?.env?.NODE_ENV;
var DEV = node_env && !node_env.toLowerCase().startsWith('prod');

// Store the references to globals in case someone tries to monkey patch these, causing the below
// to de-opt (this occurs often when using popular extensions).
var is_array = Array.isArray;
var index_of = Array.prototype.indexOf;
var includes = Array.prototype.includes;
var array_from = Array.from;
var define_property = Object.defineProperty;
var get_descriptor = Object.getOwnPropertyDescriptor;
var get_descriptors = Object.getOwnPropertyDescriptors;
var object_prototype = Object.prototype;
var array_prototype = Array.prototype;
var get_prototype_of = Object.getPrototypeOf;
var is_extensible = Object.isExtensible;

/**
 * @param {any} thing
 * @returns {thing is Function}
 */
function is_function(thing) {
	return typeof thing === 'function';
}

const noop = () => {};

// Adapted from https://github.com/then/is-promise/blob/master/index.js
// Distributed under MIT License https://github.com/then/is-promise/blob/master/LICENSE

/**
 * @template [T=any]
 * @param {any} value
 * @returns {value is PromiseLike<T>}
 */
function is_promise(value) {
	return typeof value?.then === 'function';
}

/** @param {Function} fn */
function run(fn) {
	return fn();
}

/** @param {Array<() => void>} arr */
function run_all(arr) {
	for (var i = 0; i < arr.length; i++) {
		arr[i]();
	}
}

/**
 * TODO replace with Promise.withResolvers once supported widely enough
 * @template [T=void]
 */
function deferred() {
	/** @type {(value: T) => void} */
	var resolve;

	/** @type {(reason: any) => void} */
	var reject;

	/** @type {Promise<T>} */
	var promise = new Promise((res, rej) => {
		resolve = res;
		reject = rej;
	});

	// @ts-expect-error
	return { promise, resolve, reject };
}

/**
 * When encountering a situation like `let [a, b, c] = $derived(blah())`,
 * we need to stash an intermediate value that `a`, `b`, and `c` derive
 * from, in case it's an iterable
 * @template T
 * @param {ArrayLike<T> | Iterable<T>} value
 * @param {number} [n]
 * @returns {Array<T>}
 */
function to_array(value, n) {
	// return arrays unchanged
	if (Array.isArray(value)) {
		return value;
	}

	// if `n` is unspecified (indicates a rest element, which means
	// we're not concerned about unbounded iterables) convert to an
	// array with `Array.from`
	if (n === undefined) {
		return Array.from(value);
	}

	// if value is array-like but not iterable, copy at most `n` values
	if (!(Symbol.iterator in Object(value))) {
		const length = Math.min(n, /** @type {ArrayLike<T>} */ (value).length);
		return Array.from({ length }, (_, i) => /** @type {ArrayLike<T>} */ (value)[i]);
	}

	// otherwise, populate an array with `n` values

	/** @type {T[]} */
	const array = [];

	for (const element of /** @type {Iterable<T>} */ (value)) {
		array.push(element);
		if (array.length === n) break;
	}

	return array;
}

// General flags
const DERIVED = 1 << 1;
const EFFECT = 1 << 2;
const RENDER_EFFECT = 1 << 3;
/**
 * An effect that does not destroy its child effects when it reruns.
 * Runs as part of render effects, i.e. not eagerly as part of tree traversal or effect flushing.
 */
const MANAGED_EFFECT = 1 << 24;
/**
 * An effect that does not destroy its child effects when it reruns (like MANAGED_EFFECT).
 * Runs eagerly as part of tree traversal or effect flushing.
 */
const BLOCK_EFFECT = 1 << 4;
const BRANCH_EFFECT = 1 << 5;
const ROOT_EFFECT = 1 << 6;
const BOUNDARY_EFFECT = 1 << 7;
/**
 * Set on the effect that `pause_effect` was called on, i.e. the root of a paused subtree,
 * as opposed to its descendants which are merely `INERT`. This allows `resume_effect` on
 * an ancestor to skip subtrees that were paused for their own reasons (such as a block
 * whose condition is still false) rather than resurrecting them.
 */
const PAUSED = 1 << 8;
/**
 * Indicates that a reaction is connected to an effect root — either it is an effect,
 * or it is a derived that is depended on by at least one effect. If a derived has
 * no dependents, we can disconnect it from the graph, allowing it to either be
 * GC'd or reconnected later if an effect comes to depend on it again
 */
const CONNECTED = 1 << 9;
const CLEAN = 1 << 10;
const DIRTY = 1 << 11;
const MAYBE_DIRTY = 1 << 12;
const INERT = 1 << 13;
const DESTROYED = 1 << 14;
/** Set once a reaction has run for the first time */
const REACTION_RAN = 1 << 15;
/** Effect is in the process of getting destroyed. Can be observed in child teardown functions */
const DESTROYING = 1 << 25;

// Flags exclusive to effects
/**
 * 'Transparent' effects do not create a transition boundary.
 * This is on a block effect 99% of the time but may also be on a branch effect if its parent block effect was pruned
 */
const EFFECT_TRANSPARENT = 1 << 16;
const EAGER_EFFECT = 1 << 17;
const HEAD_EFFECT = 1 << 18;
const EFFECT_PRESERVED = 1 << 19;
const USER_EFFECT = 1 << 20;
const EFFECT_OFFSCREEN = 1 << 25;

// Flags used for async
const REACTION_IS_UPDATING = 1 << 21;
const ASYNC = 1 << 22;

const ERROR_VALUE = 1 << 23;

/** A run of the reaction asked for an abort signal (see `getAbortSignal`) */
const HAS_ABORT_CONTROLLER = 1 << 27;

// Flags exclusive to deriveds
/** The global state of the derived is a value that was assigned to it, rather than a run of it */
const ASSIGNED = 1 << 26;

const STATE_SYMBOL = Symbol('$state');
/** Marks component export objects, so that `proxy(...)` leaves them untouched */
const COMPONENT_SYMBOL = Symbol('component');
const LEGACY_PROPS = Symbol('legacy props');
const PROXY_PATH_SYMBOL = Symbol('proxy path');
const ATTRIBUTES_CACHE = Symbol('attributes');
const CLASS_CACHE = Symbol('class');
const STYLE_CACHE = Symbol('style');
const TEXT_CACHE = Symbol('text');
const FORM_RESET_HANDLER = Symbol('form reset');
/** An anchor might change, via this symbol on the original anchor we can tell HMR about the updated anchor */
const HMR_ANCHOR = Symbol('hmr anchor');
const ELEMENT_NODE = 1;
const DOCUMENT_FRAGMENT_NODE = 11;

const EACH_ITEM_REACTIVE = 1;
const EACH_INDEX_REACTIVE = 1 << 1;
/** See EachBlock interface metadata.is_controlled for an explanation what this is */
const EACH_IS_CONTROLLED = 1 << 2;
const EACH_IS_ANIMATED = 1 << 3;
const EACH_ITEM_IMMUTABLE = 1 << 4;

const PROPS_IS_IMMUTABLE = 1;
const PROPS_IS_RUNES = 1 << 1;
const PROPS_IS_UPDATED = 1 << 2;
const PROPS_IS_BINDABLE = 1 << 3;
const PROPS_IS_LAZY_INITIAL = 1 << 4;

const TRANSITION_IN = 1;
const TRANSITION_OUT = 1 << 1;
const TRANSITION_GLOBAL = 1 << 2;

const TEMPLATE_FRAGMENT = 1;
const HYDRATION_ERROR = {};

const UNINITIALIZED = Symbol('uninitialized');

// Dev-time component properties
const FILENAME = Symbol('filename');

const NAMESPACE_HTML = 'http://www.w3.org/1999/xhtml';
const NAMESPACE_SVG = 'http://www.w3.org/2000/svg';
const NAMESPACE_MATHML = 'http://www.w3.org/1998/Math/MathML';

/* This file is generated by scripts/process-messages/index.js. Do not edit! */


var bold = 'font-weight: bold';
var normal = 'font-weight: normal';

/**
 * Detected reactivity loss when reading `%name%`. This happens when state is read in an async function after an earlier `await`
 * @param {string} name
 */
function await_reactivity_loss(name) {
	if (DEV) {
		console.warn(`%c[svelte] await_reactivity_loss\n%cDetected reactivity loss when reading \`${name}\`. This happens when state is read in an async function after an earlier \`await\`\nhttps://svelte.dev/e/await_reactivity_loss`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/await_reactivity_loss`);
	}
}

/**
 * Reading a derived belonging to a now-destroyed effect may result in stale values
 */
function derived_inert() {
	if (DEV) {
		console.warn(`%c[svelte] derived_inert\n%cReading a derived belonging to a now-destroyed effect may result in stale values\nhttps://svelte.dev/e/derived_inert`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/derived_inert`);
	}
}

/**
 * %handler% should be a function. Did you mean to %suggestion%?
 * @param {string} handler
 * @param {string} suggestion
 */
function event_handler_invalid(handler, suggestion) {
	if (DEV) {
		console.warn(`%c[svelte] event_handler_invalid\n%c${handler} should be a function. Did you mean to ${suggestion}?\nhttps://svelte.dev/e/event_handler_invalid`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/event_handler_invalid`);
	}
}

/**
 * %parent% passed property `%prop%` to %child% with `bind:`, but its parent component %owner% did not declare `%prop%` as a binding. Consider creating a binding between %owner% and %parent% (e.g. `bind:%prop%={...}` instead of `%prop%={...}`)
 * @param {string} parent
 * @param {string} prop
 * @param {string} child
 * @param {string} owner
 */
function ownership_invalid_binding(parent, prop, child, owner) {
	if (DEV) {
		console.warn(`%c[svelte] ownership_invalid_binding\n%c${parent} passed property \`${prop}\` to ${child} with \`bind:\`, but its parent component ${owner} did not declare \`${prop}\` as a binding. Consider creating a binding between ${owner} and ${parent} (e.g. \`bind:${prop}={...}\` instead of \`${prop}={...}\`)\nhttps://svelte.dev/e/ownership_invalid_binding`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/ownership_invalid_binding`);
	}
}

/**
 * Mutating unbound props (`%name%`, at %location%) is strongly discouraged. Consider using `bind:%prop%={...}` in %parent% (or using a callback) instead
 * @param {string} name
 * @param {string} location
 * @param {string} prop
 * @param {string} parent
 */
function ownership_invalid_mutation(name, location, prop, parent) {
	if (DEV) {
		console.warn(`%c[svelte] ownership_invalid_mutation\n%cMutating unbound props (\`${name}\`, at ${location}) is strongly discouraged. Consider using \`bind:${prop}={...}\` in ${parent} (or using a callback) instead\nhttps://svelte.dev/e/ownership_invalid_mutation`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/ownership_invalid_mutation`);
	}
}

/**
 * The `value` property of a `<select multiple>` element should be an array, but it received a non-array value. The selection will be kept as is.
 */
function select_multiple_invalid_value() {
	if (DEV) {
		console.warn(`%c[svelte] select_multiple_invalid_value\n%cThe \`value\` property of a \`<select multiple>\` element should be an array, but it received a non-array value. The selection will be kept as is.\nhttps://svelte.dev/e/select_multiple_invalid_value`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/select_multiple_invalid_value`);
	}
}

/**
 * Reactive `$state(...)` proxies and the values they proxy have different identities. Because of this, comparisons with `%operator%` will produce unexpected results
 * @param {string} operator
 */
function state_proxy_equality_mismatch(operator) {
	if (DEV) {
		console.warn(`%c[svelte] state_proxy_equality_mismatch\n%cReactive \`$state(...)\` proxies and the values they proxy have different identities. Because of this, comparisons with \`${operator}\` will produce unexpected results\nhttps://svelte.dev/e/state_proxy_equality_mismatch`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/state_proxy_equality_mismatch`);
	}
}

/**
 * A `<svelte:boundary>` `reset` function only resets the boundary the first time it is called
 */
function svelte_boundary_reset_noop() {
	if (DEV) {
		console.warn(`%c[svelte] svelte_boundary_reset_noop\n%cA \`<svelte:boundary>\` \`reset\` function only resets the boundary the first time it is called\nhttps://svelte.dev/e/svelte_boundary_reset_noop`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/svelte_boundary_reset_noop`);
	}
}

/**
 * The `slide` transition does not work correctly for elements with `display: %value%`
 * @param {string} value
 */
function transition_slide_display(value) {
	if (DEV) {
		console.warn(`%c[svelte] transition_slide_display\n%cThe \`slide\` transition does not work correctly for elements with \`display: ${value}\`\nhttps://svelte.dev/e/transition_slide_display`, bold, normal);
	} else {
		console.warn(`https://svelte.dev/e/transition_slide_display`);
	}
}

/** @import { TemplateNode } from '#client' */


/**
 * Use this variable to guard everything related to hydration code so it can be treeshaken out
 * if the user doesn't use the `hydrate` method and these code paths are therefore not needed.
 */
let hydrating = false;

/** @param {TemplateNode} node */
function reset(node) {
	return;
}

function next(count = 1) {
}

/** @import { Equals } from '#client' */

/** @type {Equals} */
function equals$1(value) {
	return value === this.v;
}

/**
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
function safe_not_equal(a, b) {
	return a != a
		? b == b
		: a !== b || (a !== null && typeof a === 'object') || typeof a === 'function';
}

/** @type {Equals} */
function safe_equals(value) {
	return !safe_not_equal(value, this.v);
}

/* This file is generated by scripts/process-messages/index.js. Do not edit! */


/**
 * Could not `{@render}` a non-snippet value
 * @returns {never}
 */
function invalid_snippet() {
	if (DEV) {
		const error = new Error(`invalid_snippet\nCould not \`{@render}\` a non-snippet value\nhttps://svelte.dev/e/invalid_snippet`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet`);
	}
}

/**
 * A snippet function was passed invalid arguments. Snippets should only be instantiated via `{@render ...}`
 * @returns {never}
 */
function invalid_snippet_arguments() {
	if (DEV) {
		const error = new Error(`invalid_snippet_arguments\nA snippet function was passed invalid arguments. Snippets should only be instantiated via \`{@render ...}\`\nhttps://svelte.dev/e/invalid_snippet_arguments`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet_arguments`);
	}
}

/**
 * Could not `{@render}` snippet due to the expression being `null` or `undefined`. Consider using optional chaining `{@render snippet?.()}`
 * @returns {never}
 */
function invalid_snippet_nullish() {
	if (DEV) {
		const error = new Error(`invalid_snippet_nullish\nCould not \`{@render}\` snippet due to the expression being \`null\` or \`undefined\`. Consider using optional chaining \`{@render snippet?.()}\`\nhttps://svelte.dev/e/invalid_snippet_nullish`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/invalid_snippet_nullish`);
	}
}

/**
 * `%name%(...)` can only be used during component initialisation
 * @param {string} name
 * @returns {never}
 */
function lifecycle_outside_component(name) {
	if (DEV) {
		const error = new Error(`lifecycle_outside_component\n\`${name}(...)\` can only be used during component initialisation\nhttps://svelte.dev/e/lifecycle_outside_component`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/lifecycle_outside_component`);
	}
}

/**
 * Attempted to render a snippet without a `{@render}` block. This would cause the snippet code to be stringified instead of its content being rendered to the DOM. To fix this, change `{snippet}` to `{@render snippet()}`.
 * @returns {never}
 */
function snippet_without_render_tag() {
	if (DEV) {
		const error = new Error(`snippet_without_render_tag\nAttempted to render a snippet without a \`{@render}\` block. This would cause the snippet code to be stringified instead of its content being rendered to the DOM. To fix this, change \`{snippet}\` to \`{@render snippet()}\`.\nhttps://svelte.dev/e/snippet_without_render_tag`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/snippet_without_render_tag`);
	}
}

/**
 * `%name%` is not a store with a `subscribe` method
 * @param {string} name
 * @returns {never}
 */
function store_invalid_shape(name) {
	if (DEV) {
		const error = new Error(`store_invalid_shape\n\`${name}\` is not a store with a \`subscribe\` method\nhttps://svelte.dev/e/store_invalid_shape`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/store_invalid_shape`);
	}
}

/* This file is generated by scripts/process-messages/index.js. Do not edit! */


/**
 * Using `bind:value` together with a checkbox input is not allowed. Use `bind:checked` instead
 * @returns {never}
 */
function bind_invalid_checkbox_value() {
	if (DEV) {
		const error = new Error(`bind_invalid_checkbox_value\nUsing \`bind:value\` together with a checkbox input is not allowed. Use \`bind:checked\` instead\nhttps://svelte.dev/e/bind_invalid_checkbox_value`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/bind_invalid_checkbox_value`);
	}
}

/**
 * Calling `%method%` on a component instance (of %component%) is no longer valid in Svelte 5
 * @param {string} method
 * @param {string} component
 * @returns {never}
 */
function component_api_changed(method, component) {
	if (DEV) {
		const error = new Error(`component_api_changed\nCalling \`${method}\` on a component instance (of ${component}) is no longer valid in Svelte 5\nhttps://svelte.dev/e/component_api_changed`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/component_api_changed`);
	}
}

/**
 * Attempted to instantiate %component% with `new %name%`, which is no longer valid in Svelte 5. If this component is not under your control, set the `compatibility.componentApi` compiler option to `4` to keep it working.
 * @param {string} component
 * @param {string} name
 * @returns {never}
 */
function component_api_invalid_new(component, name) {
	if (DEV) {
		const error = new Error(`component_api_invalid_new\nAttempted to instantiate ${component} with \`new ${name}\`, which is no longer valid in Svelte 5. If this component is not under your control, set the \`compatibility.componentApi\` compiler option to \`4\` to keep it working.\nhttps://svelte.dev/e/component_api_invalid_new`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/component_api_invalid_new`);
	}
}

/**
 * A derived value cannot reference itself recursively
 * @returns {never}
 */
function derived_references_self() {
	if (DEV) {
		const error = new Error(`derived_references_self\nA derived value cannot reference itself recursively\nhttps://svelte.dev/e/derived_references_self`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/derived_references_self`);
	}
}

/**
 * Keyed each block has duplicate key `%value%` at indexes %a% and %b%
 * @param {string} a
 * @param {string} b
 * @param {string | undefined | null} [value]
 * @returns {never}
 */
function each_key_duplicate(a, b, value) {
	if (DEV) {
		const error = new Error(`each_key_duplicate\n${value
			? `Keyed each block has duplicate key \`${value}\` at indexes ${a} and ${b}`
			: `Keyed each block has duplicate key at indexes ${a} and ${b}`}\nhttps://svelte.dev/e/each_key_duplicate`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/each_key_duplicate`);
	}
}

/**
 * Keyed each block has key that is not idempotent — the key for item at index %index% was `%a%` but is now `%b%`. Keys must be the same each time for a given item
 * @param {string} index
 * @param {string} a
 * @param {string} b
 * @returns {never}
 */
function each_key_volatile(index, a, b) {
	if (DEV) {
		const error = new Error(`each_key_volatile\nKeyed each block has key that is not idempotent — the key for item at index ${index} was \`${a}\` but is now \`${b}\`. Keys must be the same each time for a given item\nhttps://svelte.dev/e/each_key_volatile`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/each_key_volatile`);
	}
}

/**
 * `%rune%` cannot be used inside an effect cleanup function
 * @param {string} rune
 * @returns {never}
 */
function effect_in_teardown(rune) {
	if (DEV) {
		const error = new Error(`effect_in_teardown\n\`${rune}\` cannot be used inside an effect cleanup function\nhttps://svelte.dev/e/effect_in_teardown`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/effect_in_teardown`);
	}
}

/**
 * Effect cannot be created inside a `$derived` value that was not itself created inside an effect
 * @returns {never}
 */
function effect_in_unowned_derived() {
	if (DEV) {
		const error = new Error(`effect_in_unowned_derived\nEffect cannot be created inside a \`$derived\` value that was not itself created inside an effect\nhttps://svelte.dev/e/effect_in_unowned_derived`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/effect_in_unowned_derived`);
	}
}

/**
 * `%rune%` can only be used inside an effect (e.g. during component initialisation)
 * @param {string} rune
 * @returns {never}
 */
function effect_orphan(rune) {
	if (DEV) {
		const error = new Error(`effect_orphan\n\`${rune}\` can only be used inside an effect (e.g. during component initialisation)\nhttps://svelte.dev/e/effect_orphan`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/effect_orphan`);
	}
}

/**
 * Maximum update depth exceeded. This typically indicates that an effect reads and writes the same piece of state
 * @returns {never}
 */
function effect_update_depth_exceeded() {
	if (DEV) {
		const error = new Error(`effect_update_depth_exceeded\nMaximum update depth exceeded. This typically indicates that an effect reads and writes the same piece of state\nhttps://svelte.dev/e/effect_update_depth_exceeded`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/effect_update_depth_exceeded`);
	}
}

/**
 * Svelte's DOM operations have not been initialized. This can happen if a bundler incorrectly removes side-effect-only imports. Check the `sideEffects` setting in your package.json
 * @returns {never}
 */
function invalid_bundler_config() {
	if (DEV) {
		const error = new Error(`invalid_bundler_config\nSvelte's DOM operations have not been initialized. This can happen if a bundler incorrectly removes side-effect-only imports. Check the \`sideEffects\` setting in your package.json\nhttps://svelte.dev/e/invalid_bundler_config`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/invalid_bundler_config`);
	}
}

/**
 * `%name%(...)` cannot be used in runes mode
 * @param {string} name
 * @returns {never}
 */
function lifecycle_legacy_only(name) {
	if (DEV) {
		const error = new Error(`lifecycle_legacy_only\n\`${name}(...)\` cannot be used in runes mode\nhttps://svelte.dev/e/lifecycle_legacy_only`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/lifecycle_legacy_only`);
	}
}

/**
 * Cannot do `bind:%key%={undefined}` when `%key%` has a fallback value
 * @param {string} key
 * @returns {never}
 */
function props_invalid_value(key) {
	if (DEV) {
		const error = new Error(`props_invalid_value\nCannot do \`bind:${key}={undefined}\` when \`${key}\` has a fallback value\nhttps://svelte.dev/e/props_invalid_value`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/props_invalid_value`);
	}
}

/**
 * The `%rune%` rune is only available inside `.svelte` and `.svelte.js/ts` files
 * @param {string} rune
 * @returns {never}
 */
function rune_outside_svelte(rune) {
	if (DEV) {
		const error = new Error(`rune_outside_svelte\nThe \`${rune}\` rune is only available inside \`.svelte\` and \`.svelte.js/ts\` files\nhttps://svelte.dev/e/rune_outside_svelte`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/rune_outside_svelte`);
	}
}

/**
 * Property descriptors defined on `$state` objects must contain `value` and always be `enumerable`, `configurable` and `writable`.
 * @returns {never}
 */
function state_descriptors_fixed() {
	if (DEV) {
		const error = new Error(`state_descriptors_fixed\nProperty descriptors defined on \`$state\` objects must contain \`value\` and always be \`enumerable\`, \`configurable\` and \`writable\`.\nhttps://svelte.dev/e/state_descriptors_fixed`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/state_descriptors_fixed`);
	}
}

/**
 * Cannot set prototype of `$state` object
 * @returns {never}
 */
function state_prototype_fixed() {
	if (DEV) {
		const error = new Error(`state_prototype_fixed\nCannot set prototype of \`$state\` object\nhttps://svelte.dev/e/state_prototype_fixed`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/state_prototype_fixed`);
	}
}

/**
 * Updating state inside `$derived(...)`, `$inspect(...)` or a template expression is forbidden. If the value should not be reactive, declare it without `$state`
 * @returns {never}
 */
function state_unsafe_mutation() {
	if (DEV) {
		const error = new Error(`state_unsafe_mutation\nUpdating state inside \`$derived(...)\`, \`$inspect(...)\` or a template expression is forbidden. If the value should not be reactive, declare it without \`$state\`\nhttps://svelte.dev/e/state_unsafe_mutation`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/state_unsafe_mutation`);
	}
}

/**
 * A `<svelte:boundary>` `reset` function cannot be called while an error is still being handled
 * @returns {never}
 */
function svelte_boundary_reset_onerror() {
	if (DEV) {
		const error = new Error(`svelte_boundary_reset_onerror\nA \`<svelte:boundary>\` \`reset\` function cannot be called while an error is still being handled\nhttps://svelte.dev/e/svelte_boundary_reset_onerror`);

		error.name = 'Svelte error';

		throw error;
	} else {
		throw new Error(`https://svelte.dev/e/svelte_boundary_reset_onerror`);
	}
}

/** True if experimental.async=true */
let async_mode_flag = false;
/** True if we're not certain that we only have Svelte 5 code in the compilation */
let legacy_mode_flag = false;
/** True if $inspect.trace is used */
let tracing_mode_flag = false;
/** True if custom renderers are used */
let custom_renderers_flag = false;

function enable_legacy_mode_flag() {
	legacy_mode_flag = true;
}

/** @type {Array<() => void>} */
let micro_tasks = [];

function run_micro_tasks() {
	var tasks = micro_tasks;
	micro_tasks = [];
	run_all(tasks);
}

/**
 * @param {() => void} fn
 */
function queue_micro_task(fn) {
	if (micro_tasks.length === 0 && !is_flushing_sync) {
		var tasks = micro_tasks;
		queueMicrotask(() => {
			// If this is false, a flushSync happened in the meantime. Do _not_ run new scheduled microtasks in that case
			// as the ordering of microtasks would be broken at that point - consider this case:
			// - queue_micro_task schedules microtask A to flush task X
			// - synchronously after, flushSync runs, processing task X
			// - synchronously after, some other microtask B is scheduled, but not through queue_micro_task but for example a Promise.resolve() in user code
			// - synchronously after, queue_micro_task schedules microtask C to flush task Y
			// - one tick later, microtask A now resolves, flushing task Y before microtask B, which is incorrect
			// This if check prevents that race condition (that realistically will only happen in tests)
			if (tasks === micro_tasks) run_micro_tasks();
		});
	}

	micro_tasks.push(fn);
}

/**
 * Synchronously run any queued tasks.
 */
function flush_tasks() {
	while (micro_tasks.length > 0) {
		run_micro_tasks();
	}
}

/** @import { Derived, Signal } from '#client' */

const STATUS_MASK = ~(DIRTY | MAYBE_DIRTY | CLEAN);

/**
 * @param {Signal} signal
 * @param {number} status
 */
function set_signal_status(signal, status) {
	signal.f = (signal.f & STATUS_MASK) | status;
}

/**
 * Set a derived's status to CLEAN or MAYBE_DIRTY based on its connection state.
 * @param {Derived} derived
 */
function update_derived_status(derived) {
	// Only mark as MAYBE_DIRTY if disconnected and has dependencies.
	if ((derived.f & CONNECTED) !== 0 || derived.edges === null) {
		set_signal_status(derived, CLEAN);
	} else {
		set_signal_status(derived, MAYBE_DIRTY);
	}
}

/**
 * @param {string} label
 * @returns {Error & { stack: string } | null}
 */
function get_error(label) {
	const error = new Error();
	const stack = get_stack();

	if (stack.length === 0) {
		return null;
	}

	stack.unshift('\n');

	define_property(error, 'stack', {
		value: stack.join('\n')
	});

	define_property(error, 'name', {
		value: label
	});

	return /** @type {Error & { stack: string }} */ (error);
}

/**
 * @returns {string[]}
 */
function get_stack() {
	// @ts-ignore - doesn't exist everywhere
	const limit = Error.stackTraceLimit;
	// @ts-ignore - doesn't exist everywhere
	Error.stackTraceLimit = Infinity;
	const stack = new Error().stack;
	// @ts-ignore - doesn't exist everywhere
	Error.stackTraceLimit = limit;

	if (!stack) return [];

	const lines = stack.split('\n');
	const new_lines = [];

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const posixified = line.replaceAll('\\', '/');

		if (line.trim() === 'Error') {
			continue;
		}

		if (line.includes('validate_each_keys')) {
			return [];
		}

		if (posixified.includes('svelte/src/internal') || posixified.includes('node_modules/.vite')) {
			continue;
		}

		new_lines.push(line);
	}

	return new_lines;
}

/**
 * @typedef {{ p: Context | null, c: Map<unknown, unknown> | null }} Context
 */

/**
 * @param {Context} context
 * @returns {Map<unknown, unknown> | null}
 */
function get_parent_context(context) {
	let parent = context.p;
	while (parent !== null && parent.c === null) {
		parent = parent.p;
	}
	return parent?.c ?? null;
}

/**
 * @param {Context | null} context
 * @param {string} name
 * @returns {Map<unknown, unknown>}
 */
function get_or_init_context_map(context, name) {
	if (context === null) {
		lifecycle_outside_component(name);
	}

	return (context.c ??= new Map(get_parent_context(context) || undefined));
}

/** @import { ComponentContext, DevStackEntry, Effect } from '#client' */

/** @type {ComponentContext | null} */
let component_context = null;

/** @param {ComponentContext | null} context */
function set_component_context(context) {
	component_context = context;
}

/** @type {DevStackEntry | null} */
let dev_stack = null;

/** @param {DevStackEntry | null} stack */
function set_dev_stack(stack) {
	dev_stack = stack;
}

/**
 * Execute a callback with a new dev stack entry
 * @param {() => any} callback - Function to execute
 * @param {DevStackEntry['type']} type - Type of block/component
 * @param {any} component - Component function
 * @param {number} line - Line number
 * @param {number} column - Column number
 * @param {Record<string, any>} [additional] - Any additional properties to add to the dev stack entry
 * @returns {any}
 */
function add_svelte_meta(callback, type, component, line, column, additional) {
	const parent = dev_stack;

	dev_stack = {
		type,
		file: component[FILENAME],
		line,
		column,
		parent,
		...additional
	};

	try {
		return callback();
	} finally {
		dev_stack = parent;
	}
}

/**
 * The current component function. Different from current component context:
 * ```html
 * <!-- App.svelte -->
 * <Foo>
 *   <Bar /> <!-- context == Foo.svelte, function == App.svelte -->
 * </Foo>
 * ```
 * @type {ComponentContext['function']}
 */
let dev_current_component_function = null;

/** @param {ComponentContext['function']} fn */
function set_dev_current_component_function(fn) {
	dev_current_component_function = fn;
}

/**
 * Retrieves the context set with the specified `key` in the current component or any of its
 * ancestors. If multiple components set the same key, the value from the closest one is returned.
 * A `setContext` call in the current component is only visible to `getContext` calls that run after it.
 * Must be called during component initialisation.
 *
 * [`createContext`](https://svelte.dev/docs/svelte/svelte#createContext) is a type-safe alternative.
 *
 * @template T
 * @param {any} key
 * @returns {T}
 */
function getContext(key) {
	const context_map = get_or_init_context_map(component_context, 'getContext');
	const result = /** @type {T} */ (context_map.get(key));
	return result;
}

/**
 * Associates an arbitrary `context` object with the current component and the specified `key`
 * and returns that object. The context is then available to the component itself and all of its
 * descendants (including slotted content) with `getContext`.
 *
 * Like lifecycle functions, this must be called during component initialisation.
 *
 * [`createContext`](https://svelte.dev/docs/svelte/svelte#createContext) is a type-safe alternative.
 *
 * @template T
 * @param {any} key
 * @param {T} context
 * @returns {T}
 */
function setContext(key, context) {
	const context_map = get_or_init_context_map(component_context, 'setContext');

	context_map.set(key, context);
	return context;
}

/**
 * Checks whether a given `key` has been set in the context of the current component or any of
 * its ancestors. Must be called during component initialisation.
 *
 * @param {any} key
 * @returns {boolean}
 */
function hasContext(key) {
	const context_map = get_or_init_context_map(component_context, 'hasContext');
	return context_map.has(key);
}

/**
 * @param {Record<string, unknown>} props
 * @param {any} runes
 * @param {Function} [fn]
 * @returns {void}
 */
function push$1(props, runes = false, fn) {
	component_context = {
		p: component_context,
		i: false,
		c: null,
		e: null,
		s: props,
		x: null,
		r: /** @type {Effect} */ (active_effect),
		l: legacy_mode_flag && !runes ? { s: null, u: null, $: [] } : null
	};

	if (DEV) {
		// component function
		component_context.function = fn;
		dev_current_component_function = fn;
	}
}

/**
 * @template {Record<string, any>} T
 * @param {T} [component]
 * @returns {T}
 */
function pop(component) {
	var context = /** @type {ComponentContext} */ (component_context);
	var effects = context.e;

	if (effects !== null) {
		context.e = null;

		for (var fn of effects) {
			create_user_effect(fn);
		}
	}

	if (component !== undefined) {
		context.x = component;
	}

	context.i = true;

	component_context = context.p;

	if (DEV) {
		dev_current_component_function = component_context?.function ?? null;
	}

	return mark_as_component(component);
}

/**
 * Add a symbol to the object (or create one if undefined) to mark it as a component so it isn't proxified.
 * @param {any} component
 */
function mark_as_component(component = {}) {
	define_property(component, COMPONENT_SYMBOL, { value: true });
	return component;
}

/** @returns {boolean} */
function is_runes() {
	return !legacy_mode_flag || (component_context !== null && component_context.l === null);
}

/** @import { Renderer } from './types.js'; */


/**
 * @type {Renderer<any> | null}
 */
let current_renderer = null;

/** @import { Effect, Source, Value } from '#client' */
/** @import { Batch } from './batch.js' */

/**
 * @param {Blocker[]} blockers
 * @param {Array<() => any>} sync
 * @param {Array<() => Promise<any>>} async
 * @param {(values: Value[]) => any} fn
 */
function flatten(blockers, sync, async, fn) {
	var deriveds = sync.map(is_runes() ? derived$1 : derived_safe_equal);

	if (DEV) {
		deriveds.forEach((d, i) => {
			// TODO this is kinda useful for debugging but a lousy implementation —
			// maybe the compiler could pass through the template string
			d.label = sync[i]
				.toString()
				.replace('() => ', '')
				.replaceAll('$.eager(() => ', '$state.eager(')
				.replace(/\$\.get\((.+?)\)/g, (_, id) => id);
		});
	}

	{
		fn(deriveds);
		return;
	}
}

/**
 * Captures the current effect context so that we can restore it after
 * some asynchronous work has happened (so that e.g. `await a + b`
 * causes `b` to be registered as a dependency).
 */
function capture() {
	var previous_effect = /** @type {Effect} */ (active_effect);
	var previous_reaction = active_reaction;
	var previous_component_context = component_context;
	var previous_batch = /** @type {Batch} */ (current_batch);

	if (DEV) {
		var previous_dev_stack = dev_stack;
	}

	/**
	 * @param {Batch | null} [batch] the batch to continue in, if not the one that was active before
	 */
	return function restore(batch = previous_batch) {
		set_active_effect(previous_effect);
		set_active_reaction(previous_reaction);
		set_component_context(previous_component_context);

		if (batch !== null && (previous_effect.f & DESTROYED) === 0) {
			// A batch that was merged into another one continues as that one.
			// TODO we only need the check here because `{#await ...}` blocks
			// are anomalous. Once we retire them we can get rid of it
			merge_target(batch).activate();
		}

		if (DEV) {
			set_reactivity_loss_tracker(null);
			set_dev_stack(previous_dev_stack);
		}
	};
}

/**
 * Reset `current_async_effect` after the `promise` resolves, so
 * that we can emit `await_reactivity_loss` warnings
 * @template T
 * @param {Promise<T>} promise
 * @returns {Promise<() => T>}
 */
async function track_reactivity_loss(promise) {
	var previous_reactivity_loss_tracker = reactivity_loss_tracker;
	// Ensure that unrelated reads after an async operation is kicked off don't cause false positives
	queueMicrotask(() => {
		if (reactivity_loss_tracker === previous_reactivity_loss_tracker) {
			set_reactivity_loss_tracker(null);
		}
	});

	var value = await promise;

	return () => {
		set_reactivity_loss_tracker(previous_reactivity_loss_tracker);
		// While this can result in false negatives it also guards against the more important
		// false positives that would occur if this is the last in a chain of async operations,
		// and the reactivity_loss_tracker would then stay around until the next async operation happens.
		queueMicrotask(() => {
			if (reactivity_loss_tracker === previous_reactivity_loss_tracker) {
				set_reactivity_loss_tracker(null);
			}
		});

		return value;
	};
}

function unset_context(deactivate_batch = true) {
	set_active_effect(null);
	set_active_reaction(null);
	set_component_context(null);
	if (deactivate_batch) current_batch?.deactivate();

	if (DEV) {
		set_reactivity_loss_tracker(null);
		set_dev_stack(null);
	}
}

/**
 * The batch that `batch` was merged into, if any (transitively), else `batch` itself
 * @param {Batch} batch
 */
function merge_target(batch) {
	while (batch.merged !== null) batch = batch.merged;
	return batch;
}

/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
/** @import { Batch } from './batch.js'; */

/**
 * This allows us to track 'reactivity loss' that occurs when signals
 * are read after a non-context-restoring `await`. Dev-only
 * @type {{ effect: Effect, effect_deps: Set<Value>, warned: boolean } | null}
 */
let reactivity_loss_tracker = null;

/** @param {{ effect: Effect, effect_deps: Set<Value>, warned: boolean } | null} v */
function set_reactivity_loss_tracker(v) {
	reactivity_loss_tracker = v;
}

const recent_async_deriveds = new Set();

/**
 * @template V
 * @param {() => V} fn
 * @returns {Derived<V>}
 */
/*#__NO_SIDE_EFFECTS__*/
function derived$1(fn) {
	var flags = DERIVED | DIRTY;

	if (active_effect !== null) {
		// Since deriveds are evaluated lazily, any effects created inside them are
		// created too late to ensure that the parent effect is added to the tree
		active_effect.f |= EFFECT_PRESERVED;
	}

	/** @type {Derived<V>} */
	const signal = {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals: equals$1,
		f: flags,
		fn,
		reactions: null,
		rv: 0,
		v: /** @type {V} */ (UNINITIALIZED),
		wv: 0,
		parent: active_effect,
		ac: null
	};

	if (DEV && tracing_mode_flag) {
		signal.created = get_error('created at');
	}

	return signal;
}

const OBSOLETE = Symbol('obsolete');

/**
 * @template V
 * @param {() => V} fn
 * @returns {Derived<V>}
 */
/*#__NO_SIDE_EFFECTS__*/
function user_derived(fn) {
	const d = derived$1(fn);

	push_reaction_value(d);

	return d;
}

/**
 * @template V
 * @param {() => V} fn
 * @returns {Derived<V>}
 */
/*#__NO_SIDE_EFFECTS__*/
function derived_safe_equal(fn) {
	const signal = derived$1(fn);
	signal.equals = safe_equals;
	return signal;
}

/**
 * @param {Derived} derived
 * @returns {void}
 */
function destroy_derived_effects(derived) {
	var effects = derived.effects;

	if (effects !== null) {
		derived.effects = null;

		for (var i = 0; i < effects.length; i += 1) {
			destroy_effect(/** @type {Effect} */ (effects[i]));
		}
	}
}

/**
 * The currently updating deriveds, used to detect infinite recursion
 * in dev mode and provide a nicer error than 'too much recursion'
 * @type {Derived[]}
 */
let stack = [];

/**
 * @template T
 * @param {Derived} derived
 * @returns {T}
 */
function execute_derived(derived) {
	var prev_active_effect = active_effect;
	var parent = derived.parent;

	if (
		!is_destroying_effect &&
		parent !== null &&
		derived.v !== UNINITIALIZED && // if it was never evaluated before, it's guaranteed to fail downstream, so we try to execute instead
		(parent.f & (DESTROYED | INERT)) !== 0
	) {
		derived_inert();

		// (as if it ran — it can't change anymore)
		update_derived_status(derived);

		return derived.v;
	}

	// Check before pushing, so that a recursive call doesn't remove the outer evaluation from the stack.
	if (DEV && includes.call(stack, derived)) {
		derived_references_self();
	}

	set_active_effect(parent);

	var prev_eager_effects = eager_effects;

	if (DEV) {
		set_eager_effects(new Set());
		stack.push(derived);
	}

	try {
		destroy_derived_effects(derived);
		return update_reaction(derived);
	} finally {
		set_active_effect(prev_active_effect);

		if (DEV) {
			set_eager_effects(prev_eager_effects);
			stack.pop();
		}
	}
}

/**
 * Update the global state of a derived, adopting the active batch's run if its view has
 * become the real world (e.g. because a fork was committed), or re-evaluating it otherwise.
 * `signal` can be a source, too, which is cheaper than checking first (this is called for every dependency that
 * is checked): only reactions ever get a dirty status, so `is_dirty` returns `false` for a source right away
 * @param {Value} signal
 * @returns {void}
 */
function update_derived(signal) {
	var derived = /** @type {Derived} */ (signal);

	if (!is_dirty(derived)) return;

	var records = view_batch?.records;
	var record = records?.get(derived);

	if (record !== undefined && is_current(record.deps, record.dv)) {
		/** @type {Map<Reaction, BatchRecord>} */ (records).delete(derived);
		promote_record(derived, record);
	} else {
		// (the result is stored by `update_dependencies`)
		execute_derived(derived);
	}
}

/**
 * The value of `derived` as the view of the world of the active batch sees it, with its version: an
 * assigned value that holds, or a run of it whose versions are what the view holds — a record in the
 * batch, or the derived itself (i.e. its global state) — or else a new run. Results are cached for the
 * lifetime of the view (see `view_cache`), unless the derived is disconnected, in which case nothing
 * would remove them from the cache when they become stale — they are only reused within one derived read,
 * until the next explicit write (see `get_view_check`).
 * @param {Derived} derived
 * @returns {Derived | DerivedRecord | BatchValue}
 */
function get_view(derived) {
	var cache = /** @type {Map<Derived, Derived | DerivedRecord | BatchValue>} */ (view_cache);
	var entry = cache.get(derived);

	if (entry !== undefined) return entry;

	// (only allocated once checks get expensive, see `is_current`)
	if (derived_checks !== null && (derived.f & CONNECTED) === 0) {
		entry = get_view_check(derived);
		if (entry !== undefined) return entry;
	}

	var checks_version = derived_checks_version;
	var batch = /** @type {Batch} */ (view_batch);

	// What the view holds for the derived is a write to it — an assignment (in this batch, or made while it commits),
	// or the value from before another batch's assignment that this view undoes — or else its global state. An assigned value
	// holds until one of the derived's dependencies — what its run in this view (its record in the batch, if
	// any, else its global run) read — is written after it (see `changed_since`). The value from before an
	// undone assignment is only used if it was assigned, too: a computed value was computed in some other
	// view of the world, and may depend on writes that this view undoes
	var written = /** @type {Map<Value, BatchValue>} */ (batch_values).get(derived);
	var held = written ?? derived;
	var assigned = written === undefined ? (derived.f & ASSIGNED) !== 0 : written.assigned;
	var record = /** @type {DerivedRecord | undefined} */ (batch.get_record(derived));

	if (assigned && !changed_since((record ?? derived).deps, held.wv)) {
		entry = held;
	} else if (record !== undefined && is_current(record.deps, record.dv)) {
		entry = record;
	} else if (
		written === undefined &&
		!assigned &&
		derived.dv !== null &&
		is_current(derived.deps, derived.dv)
	) {
		entry = derived;
	} else {
		execute_derived(derived);

		// the run is stored in the batch, unless it is the real-world value (see `update_record`)
		entry = /** @type {DerivedRecord | undefined} */ (batch.records?.get(derived)) ?? derived;
	}

	if ((derived.f & CONNECTED) !== 0) {
		cache.set(derived, entry);
	} else if (derived_checks !== null) {
		set_view_check(derived, entry, checks_version);
	}

	return entry;
}

/**
 * @param {Derived} derived
 */
function freeze_derived_effects(derived) {
	if (derived.effects === null) return;

	for (const e of derived.effects) {
		// if the effect has a teardown function or abort signal, call it
		if (e.teardown || (e.f & HAS_ABORT_CONTROLLER) !== 0) {
			e.teardown?.();

			// make it a noop so it doesn't get called again if the derived
			// is unfrozen. we don't set it to `null`, because the existence
			// of a teardown function is what determines whether the
			// effect runs again during unfreezing (but not for teardown-only effects)
			if (e.fn !== null) e.teardown = noop;

			remove_reactions(e);
			destroy_effect_children(e);
		}
	}
}

/**
 * @param {Derived} derived
 */
function unfreeze_derived_effects(derived) {
	if (derived.effects === null) return;

	for (const e of derived.effects) {
		// if the effect was previously frozen — indicated by the presence
		// of a teardown function — unfreeze it
		if (e.teardown && e.fn !== null) {
			update_effect(e);
		}
	}
}

/** @import { Fork } from 'svelte' */
/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */
/** @import { Boundary } from '../dom/blocks/boundary.js' */

/** @type {Batch | null} */
let first_batch = null;

/** @type {Batch | null} */
let last_batch = null;

/** @type {Batch | null} */
let current_batch = null;

/**
 * The batch currently being processed (see `#process`)
 * @type {Batch | null}
 */
let processing_batch = null;

/**
 * @typedef {Object} TeardownContext
 * @property {Map<Value, BatchValue>} reverted_values What teardowns see instead of the values sources hold: the values
 * from before the writes that caused the teardowns (the `previous` of the batch being processed, see `flush`). For
 * block effects that re-run right away because of a user effect's writes, also the writes of the effects that ran
 * before it in the same commit, which apply (see `flush_queued_effects`)
 * @property {Map<Derived, BatchValue>} derived_cache The values of deriveds in this view (see `runtime.js#teardown_view`),
 * until it changes
 * @property {TeardownContext | null} parent The context to restore after a nested flush or eager block
 */

/**
 * Effect teardowns revert the writes that caused them (see `runtime.js#teardown_view`).
 * (A teardown outside of a flush reverts nothing, but gets a context to cache its deriveds in, for as long as it
 * runs — see `execute_effect_teardown`)
 * @type {TeardownContext | null}
 */
let teardown_context = null;

/** @param {TeardownContext | null} context */
function set_teardown_context(context) {
	teardown_context = context;
}

/** @param {Map<Value, BatchValue>} [values] */
function push_teardown_context(values) {
	var context = (teardown_context = {
		reverted_values: new Map(teardown_context?.reverted_values),
		derived_cache: new Map(),
		parent: teardown_context
	});

	for (const [source, value] of values ?? []) context.reverted_values.set(source, value);

	return context;
}

/**
 * A write in a teardown remains visible after returning to an enclosing teardown view,
 * and the deriveds that teardowns evaluated may depend on it
 * @param {Value} source
 */
function teardown_write(source) {
	for (var context = teardown_context; context !== null; context = context.parent) {
		context.reverted_values.delete(source);
		context.derived_cache.clear();
	}
}

/**
 * When time travelling (i.e. working in one batch, while other batches
 * still have ongoing work), we ignore the real values of affected
 * signals in favour of their values within the batch — along with their
 * versions: the batch's writes, and the values from before the writes of
 * other batches, which its view of the world undoes (see `activate`).
 * `null` means that the real world (i.e. the latest values) applies.
 * Doesn't contain computed deriveds, these are in {@link view_cache}.
 * @type {Map<Value, BatchValue> | null}
 */
let batch_values = null;

/**
 * The values of deriveds in the active view of the world, for as long as it is active (see `get_view`):
 * a record of a run (in which case `e` tells whether its value is an error), the derived itself if its
 * global state applies, or the write to it that holds (an assignment). Exists whenever `batch_values` does
 * @type {Map<Derived, Derived | DerivedRecord | BatchValue> | null}
 */
let view_cache = null;

/**
 * The batch whose view of the world is active (see `activate`). Block and async
 * effects that run while it is processed, and deriveds evaluated with values
 * that are not the latest, are recorded in this batch
 * @type {Batch | null}
 */
let view_batch = null;

/** @type {Effect | null} */
let last_scheduled_effect = null;

/**
 * Batches whose view of the world changed because another batch committed, and that
 * therefore need to be processed again once the current flush is done (see `#commit`)
 * @type {Set<Batch>}
 */
var rebases = new Set();

/**
 * Boundaries currently showing their `pending` snippet
 * @type {Set<Boundary>}
 */
const pending_boundaries = new Set();

let is_flushing_sync = false;

/**
 * During traversal, this is an array. Newly created effects are (if not immediately
 * executed) pushed to this array, rather than going through the scheduling
 * rigamarole that would cause another turn of the flush loop.
 * @type {Effect[] | null}
 */
let collected_effects = null;

/**
 * An array of effects that are marked during traversal as a result of a `set`
 * (not `internal_set`) call. These will be added to the next batch and
 * trigger another `batch.process()`
 * @type {Effect[] | null}
 * @deprecated when we get rid of legacy mode and stores, we can get rid of this
 */
let legacy_updates = null;

var flush_count = 0;

/** Sources whose DEV update counts and stack traces need resetting after the flush. @type {Set<Value>} */
const source_stacks = new Set();

/**
 * A set of signals we have already seen while traversing in `batch.mark`.
 * Not always set to balance the common case of sources only having a couple
 * of (transitive) dependencies (where always creating a Set would be bad for perf)
 * with the edge case of extremely deep or wide dependency arrays with cycles.
 * @type {Set<any> | null}
 */
var seen = null;
/** Number of transitive dependencies, see {@link seen} for more info */
var count_deps = 0;

let uid = 1;

/** @type {number | null} */
let last_processed = null;

class Batch {
	id = uid++;

	/** True as soon as `#process` was called */
	started = false;

	linked = true;

	/** @type {Batch | null} */
	prev = null;

	/** @type {Batch | null} */
	next = null;

	/** @type {Map<Effect, ReturnType<typeof deferred<any>>>} */
	async_deriveds = new Map();

	/**
	 * The current values (and their versions) of any sources that are updated in this batch,
	 * including deriveds that were overridden via assignment — until it commits them (see `#commit`).
	 * Its keys are those of `this.previous`, plus the sources this batch gave their first value. `e` says whether
	 * the value is an error
	 * @type {Map<Value, BatchValue>}
	 */
	current = new Map();

	/**
	 * The values (and their versions) of any sources that are updated in this batch _before_ those updates took place.
	 * For a derived, `assigned` says whether its value before was assigned, too (otherwise it was computed).
	 * A source that this batch gave its first value (e.g. an async expression that resolved for the first time) has
	 * no entry: there's no value from before it, so other views can't undo the write, and teardowns don't revert it.
	 * @type {Map<Value, BatchValue>}
	 */
	previous = new Map();

	/**
	 * Results of reactions that belong to this batch rather than to the real world:
	 * deriveds evaluated in this batch's view of the world with values that are not the
	 * latest ones, and block/async effects that ran while this batch was processed.
	 * Effect records become global state when the batch commits (see `promote_record`)
	 * @type {Map<Reaction, BatchRecord> | null}
	 */
	records = null;

	/**
	 * Earlier batches whose changes are part of this batch's view of the world, because
	 * they intersect with it (this batch will be merged into them, see `#merge`)
	 * @type {Batch[]}
	 */
	folded = [];

	/**
	 * When the batch is committed (and the DOM is updated), we need to remove old branches
	 * and append new ones by calling the functions added inside (if/each/key/etc) blocks.
	 * Each callback maps to the writes that apply in the teardowns it causes, if it was added
	 * while block effects re-ran eagerly (see `eager_block_writes`)
	 * @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>}
	 */
	#commit_callbacks = new Map();

	/**
	 * If a fork is discarded, we need to destroy any effects that are no longer needed
	 * (see `#commit_callbacks`)
	 * @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>}
	 */
	#discard_callbacks = new Map();

	/**
	 * Async effects that are currently in flight
	 * @type {Map<Effect, number>}
	 */
	#pending = new Map();

	/**
	 * Effects whose async work settled, waiting to be removed from `#pending`
	 * when this batch starts processing (so another batch flushing first doesn't
	 * treat this batch's boundary work as rendered before it flushes)
	 * @type {Effect[]}
	 */
	#decremented = [];

	/**
	 * A deferred that resolves when the batch is committed, used with `settled()`
	 * TODO replace with Promise.withResolvers once supported widely enough
	 * @type {{ promise: Promise<void>, resolve: (value?: any) => void, reject: (reason: unknown) => void } | null}
	 */
	#deferred = null;

	/**
	 * Effects to (re-)validate when this batch is processed next, and their status (DIRTY or MAYBE_DIRTY):
	 * those that were scheduled while it wasn't being processed (see {@link schedule}), and those whose run
	 * was deferred because it has pending work (see `#defer_effects`)
	 * @type {Map<Effect, number>}
	 */
	#unprocessed = new Map();

	/**
	 * Effects that were scheduled in this batch but not yet 'resolved' into the
	 * root effects that need to be flushed. Resolving — the upwards traversal that
	 * marks the path to each effect on the shared effect tree (see #resolve) — is
	 * deferred until the batch is processed, so that the markers are created and
	 * consumed within a single traversal. Scheduling into other batches (which can
	 * happen concurrently, e.g. while a batch is committed) can therefore never
	 * observe (and be confused by) this batch's markers.
	 * May contain duplicates — deduplication happens during resolving
	 * @type {Effect[]}
	 */
	#scheduled = [];

	/**
	 * Branches that still exist, but will be destroyed when this batch
	 * is committed — we skip over these during `#process`
	 * @type {Set<Effect>}
	 */
	#skipped_branches = new Set();

	/**
	 * Branches that this batch selected (see `unskip_effect`). A branch that is offscreen until
	 * it is committed (see `EFFECT_OFFSCREEN`) only exists in the views of the batches that selected it
	 * @type {Set<Effect>}
	 */
	#unskipped_branches = new Set();

	is_fork = false;

	/**
	 * The batch that this one was merged into, if any (see `#merge`). Its async work that is still in flight
	 * continues as part of that one
	 * @type {Batch | null}
	 */
	merged = null;

	/**
	 * Batches whose runs this batch aborted. Merge into them before waiting for pending work.
	 * Requests belong to this batch because a synchronous derived can abort outside traversal,
	 * before an unrelated batch is processed (e.g. a fork being committed).
	 * @type {Set<Batch>}
	 */
	merge_requests = new Set();

	#committed = false;

	#decrement_queued = false;

	constructor() {
		if (last_batch === null) {
			first_batch = last_batch = this;
		} else {
			last_batch.next = this;
			this.prev = last_batch;
		}

		last_batch = this;
	}

	#is_deferred() {
		return false;
	}

	/**
	 * Whether `effect` is a branch that this batch skips, or that only exists offscreen for other batches
	 * @param {Effect} effect
	 */
	#skips(effect) {
		return (
			this.#skipped_branches.has(effect) ||
			((effect.f & EFFECT_OFFSCREEN) !== 0 && !this.#unskipped_branches.has(effect))
		);
	}

	/**
	 * Whether `effect` is inside a branch that this batch skips, i.e. doesn't exist in its view of the world
	 * @param {Effect} effect
	 */
	is_skipped(effect) {
		for (var e = /** @type {Effect | null} */ (effect); e !== null; e = e.parent) {
			if (this.#skips(e)) return true;
		}

		return false;
	}

	/**
	 * Whether async work in `effect` holds up this batch — or, with `root`, the boundary whose content `root` is.
	 * It doesn't if the effect is inside a branch that this batch skips (the branch is going to be destroyed),
	 * or inside a boundary that is pending (which shows its pending snippet in the meantime).
	 * Unlike a skipped branch, the content of a pending boundary does exist in the view of the batch: its
	 * effects are still re-validated (see `#revalidate`), they just don't keep the batch from committing
	 * @param {Effect} effect
	 * @param {Effect | null} [root]
	 */
	is_blocked_by(effect, root = null) {
		return false;
	}

	/**
	 * Whether `root` (a boundary's `#main_effect`) exists and has no blocking pending async work in this batch's view
	 * @param {Effect} root
	 */
	is_boundary_ready(root) {
		return true;
	}

	/**
	 * @param {Effect} effect
	 */
	skip_effect(effect) {
		this.#skipped_branches.add(effect);
		this.#unskipped_branches.delete(effect);
	}

	/**
	 * @param {Effect} effect
	 */
	unskip_effect(effect) {
		if (
			this.#skipped_branches.delete(effect) ||
			(!this.#unskipped_branches.has(effect) &&
				((effect.f & EFFECT_OFFSCREEN) !== 0 ||
					this.folded.some((batch) => batch.#skipped_branches.has(effect))))
		) {
			// This batch adopts a branch that it skipped (whose effects may have been reset, see `reset_branch`),
			// that so far only existed offscreen (possibly for another batch, whose view of the world its
			// effects ran in), or that a batch whose writes are part of its view skips (and so didn't run the
			// effects that its writes affect, or reset them) — re-validate its effects in this batch's view
			this.revalidate_branch(effect);
		}

		this.#unskipped_branches.add(effect);
	}

	/**
	 * Like `unskip_effect`, for a branch that was just created offscreen while this batch is processed.
	 * Its effects ran in this batch's view of the world when they were created, so there's nothing to re-validate
	 * TODO can we skip revalidation in `unskip_effect` in more cases, by detecting whether things changed
	 * inside a branch while it was skipped?
	 * @param {Effect} effect
	 */
	unskip_new_effect(effect) {
		this.#unskipped_branches.add(effect);
	}

	/**
	 * @param {Effect} effect
	 */
	revalidate_branch(effect) {
		for (var e = effect.first; e !== null; e = e.next) {
			var flags = e.f;

			// (branches nested inside that exist offscreen for other batches only are not adopted)
			if ((flags & (DESTROYED | INERT)) === 0 && !this.#skips(e)) {
				if ((flags & (BRANCH_EFFECT | ROOT_EFFECT | EAGER_EFFECT)) === 0 && e.fn !== null) {
					this.schedule(e, MAYBE_DIRTY);
				}

				this.revalidate_branch(e);
			}
		}
	}

	/**
	 * Convert the effects that were scheduled in this batch into the root effects
	 * that need to be traversed, marking the path to each effect (by clearing the
	 * `CLEAN` flag on ancestor branches) so that the traversal can find them.
	 * This happens right before traversal rather than at scheduling time, so that
	 * the markers left on the (shared) effect tree are created and consumed within
	 * a single traversal — scheduling into other batches can never observe them
	 * @returns {Effect[]}
	 */
	#resolve() {
		/** @type {Effect[]} */
		var roots = [];

		for (const effect of this.#scheduled) {
			// skip effects that are destroyed, or that already ran (e.g. because
			// they were reached by the traversal that preceded a drain iteration,
			// or because they were scheduled twice)
			if ((effect.f & DESTROYED) !== 0 || (effect.f & (DIRTY | MAYBE_DIRTY)) === 0) continue;

			var e = effect;
			var covered = false;

			while (e.parent !== null) {
				e = e.parent;
				var flags = e.f;

				if ((flags & (ROOT_EFFECT | BRANCH_EFFECT)) !== 0) {
					if ((flags & CLEAN) === 0) {
						// the path to the root was already marked, meaning the
						// root was already collected — nothing left to do
						covered = true;
						break;
					}

					e.f ^= CLEAN;
				}
			}

			if (!covered) {
				roots.push(e);
			}
		}

		this.#scheduled = [];

		return roots;
	}

	#process() {
		// Processing a batch frequently hands over to another batch (the next one, an earlier one it
		// merged into, etc). Do that iteratively rather than recursively, so that the call stack doesn't
		// grow with each hand-over — deep stacks make DEV stack capture (see `get_stack`) quadratic
		/** @type {Batch | null} */
		var batch = this;

		while (batch !== null) {
			batch = batch.#process_step();
		}
	}

	/**
	 * Processes this batch and returns the batch that needs to be processed next, if any
	 * @returns {Batch | null}
	 */
	#process_step() {
		current_batch = processing_batch = this;

		if (this.#decremented.length > 0) {
			for (const effect of this.#decremented) {
				var count = this.#pending.get(effect) ?? 0;

				if (count <= 1) {
					this.#pending.delete(effect);
				} else {
					this.#pending.set(effect, count - 1);
				}
			}

			this.#decremented.length = 0;
		}

		// A different batch view may apply, even when processing continues within the same flush.
		teardown_context?.derived_cache.clear();

		this.started = true;
		last_processed = this.id;

		// Deferred effects are rescheduled even if the batch still has pending work, because traversing the
		// tree could make an if block that contains the last blocking pending effect falsy, causing the batch
		// to no longer be deferred. If it still is, they are deferred again
		if (this.#unprocessed.size > 0) {
			for (const [e, status] of this.#unprocessed) this.#add(e, status);
			this.#unprocessed.clear();
		}

		if (DEV) {
			// track all the values that were updated during this flush,
			// so that they can be reset afterwards
			for (const value of this.current.keys()) {
				source_stacks.add(value);
			}
		}

		this.activate();

		/** @type {Effect[]} */
		var effects = (collected_effects = []);

		/** @type {Effect[]} */
		var render_effects = [];

		/**
		 * @type {Effect[]}
		 * @deprecated when we get rid of legacy mode and stores, we can get rid of this
		 */
		var updates = (legacy_updates = []);

		// Effects can be scheduled during traversal (e.g. because a parent each/await/etc
		// block updated an internal source, or because an effect invalidated itself)
		// hence we loop until there are no more scheduled effects.
		while (this.#scheduled.length > 0) {
			if (flush_count++ > 1000) {
				this.#unlink();
				infinite_loop_guard(); // TODO try to reset the tree here?
			}

			for (const root of this.#resolve()) {
				try {
					this.#traverse(root, effects, render_effects);
				} catch (e) {
					reset_branch(root, true);
					// If there's no async work left, this branch is now dead and needs
					// to be discarded to not become a zombie that is never cleaned up.
					// See https://github.com/sveltejs/svelte/issues/18221#issuecomment-4497918414
					// for a (non-minimal) reproduction that demonstrates a case where this is necessary
					// to not get follow-up false-positives via "batch has scheduled roots" invariant errors.
					if (!this.#is_deferred()) this.discard();
					throw e;
				}
			}

			if (this.#scheduled.length > 0) {
				// A later traversal may discover effects before ones we already collected.
				// Recollect them together so they are flushed in tree order, rather than
				// appending earlier effects after their later siblings.
				for (const effect of render_effects) this.#scheduled.push(effect);
				for (const effect of effects) this.#scheduled.push(effect);
				render_effects.length = 0;
				effects.length = 0;
			}
		}

		// any writes should take effect in a subsequent batch
		current_batch = null;

		if (updates.length > 0) {
			var batch = Batch.ensure();
			for (const e of updates) {
				// these were marked during traversal already (see `mark_reactions`), unless they ran since
				if ((e.f & CLEAN) === 0) batch.schedule(e, MAYBE_DIRTY);
			}
		}

		collected_effects = null;
		legacy_updates = null;

		if (this.merge_requests.size > 0) {
			const sorted = Array.from(this.merge_requests, merge_target)
				.filter((batch) => batch !== this && batch.linked && !batch.is_fork)
				.sort((a, b) => a.id - b.id);
			this.merge_requests.clear();

			if (sorted.length > 0) {
				this.#defer_effects(render_effects);
				this.#defer_effects(effects);

				/** @type {Batch} */
				var target = this;
				var i = sorted.length;

				while (i--) {
					var earlier = sorted[i];
					if (earlier === target) continue;
					earlier.#merge(target);
					target = earlier;
				}

				// Revalidate once all the writes and pending work belong to the same batch.
				return target;
			}
		}

		// if the batch has outstanding pending work, stash effects and bail
		if (this.#is_deferred()) {
			this.#defer_effects(render_effects);
			this.#defer_effects(effects);

			for (const e of this.#skipped_branches) {
				reset_branch(e);
			}

			if (updates.length > 0) {
				return /** @type {Batch} */ (/** @type {unknown} */ (current_batch));
			}

			return null;
		}

		const earlier_batch = this.#find_earlier_batch();

		if (earlier_batch) {
			// If this batch collected deferred effects during traversal, they still need
			// to run after being merged into the earlier batch.
			this.#defer_effects(render_effects);
			this.#defer_effects(effects);
			earlier_batch.#merge(this);

			return earlier_batch;
		}

		// The results of this batch are about to become the real-world state
		this.#release_records(true);

		// append/remove/resume branches
		this.#run_callbacks(this.#commit_callbacks);

		var was_flushing_effects = is_flushing_effects;
		var previous_captured_writes = captured_writes;

		try {
			is_flushing_effects = true;
			var earlier_writes = flush_queued_effects(render_effects);

			// the content has been updated, and user effects are about to see it
			if (custom_renderers_flag && before_effects !== null) ;

			flush_queued_effects(effects, earlier_writes);
		} finally {
			is_flushing_effects = was_flushing_effects;
			captured_writes = previous_captured_writes;
		}

		this.#deferred?.resolve();

		var next_batch = /** @type {Batch | null} */ (/** @type {unknown} */ (current_batch));

		if (this.#pending.size === 0 && (this.#scheduled.length === 0 || next_batch !== null)) {
			this.#unlink();
		}

		if (next_batch !== null) {
			// The next batch holds the writes made while this one committed, which cause the teardowns that run
			// when it's processed. So teardowns now revert those, and no longer this batch's: of the reverted
			// values, keep those that are the next batch's values from before its writes. (Writes made in teardowns
			// aren't among them, see `teardown_write`, so they stay visible)
			if (teardown_context !== null) {
				for (const [source, snapshot] of teardown_context.reverted_values) {
					if (next_batch.previous.get(source)?.wv !== snapshot.wv) {
						teardown_context.reverted_values.delete(source);
					}
				}
			}
		}

		return next_batch;
	}

	/**
	 * Schedule the reactions that (transitively) depend on `sources` for re-validation in this batch.
	 * They are marked MAYBE_DIRTY, which means that they are only re-run if the exact versions
	 * of their dependencies differ from the ones they last saw (in this batch's view of the world)
	 * @param {Iterable<Source>} sources
	 */
	#revalidate(sources) {
		return;
	}

	/**
	 * Traverse the effect tree, executing effects or stashing
	 * them for later execution as appropriate
	 * @param {Effect} root
	 * @param {Effect[]} effects
	 * @param {Effect[]} render_effects
	 */
	#traverse(root, effects, render_effects) {
		root.f ^= CLEAN;

		var effect = root.first;

		while (effect !== null) {
			var flags = effect.f;
			var is_branch = (flags & (BRANCH_EFFECT | ROOT_EFFECT)) !== 0;
			var is_skippable_branch = is_branch && (flags & CLEAN) !== 0;

			// (eager effects run in the real world, see `flush_eager_effects`, not in the view of the batch)
			var skip =
				is_skippable_branch || (flags & (INERT | EAGER_EFFECT)) !== 0 || this.#skips(effect);

			if (!skip && effect.fn !== null) {
				if (is_branch) {
					effect.f ^= CLEAN;
				} else if ((flags & EFFECT) !== 0) {
					effects.push(effect);
				} else if (is_dirty(effect)) {
					update_effect(effect);
				}

				var child = effect.first;

				if (child !== null) {
					effect = child;
					continue;
				}
			}

			while (effect !== null) {
				var next = effect.next;

				if (next !== null) {
					effect = next;
					break;
				}

				effect = effect.parent;
			}
		}
	}

	#find_earlier_batch() {
		for (var batch = this.prev; batch !== null; batch = batch.prev) {
			if (!batch.is_fork && this.#intersects(batch)) return batch;
		}

		return null;
	}

	/** @param {Batch} batch */
	#intersects(batch) {
		for (const source of this.current.keys()) {
			if (batch.current.has(source)) return true;
		}

		return false;
	}

	/**
	 * Take over the writes of a later batch that depends on this one, because it finished first
	 * or aborted one of this batch's runs.
	 * Values it produced (async results, deriveds) remain valid; block effects select their
	 * branches again for this batch, if needed (their selections are keyed by batch)
	 * @param {Batch} batch
	 */
	#merge(batch) {
		for (const target of batch.merge_requests) this.merge_requests.add(target);
		batch.merge_requests.clear();

		for (const [source, entry] of batch.current) {
			if (!this.previous.has(source)) {
				const previous = batch.previous.get(source);
				if (previous) this.previous.set(source, previous);
			}

			this.current.set(source, entry);
		}

		for (const [effect, deferred] of batch.async_deriveds) {
			const d = this.async_deriveds.get(effect);
			if (d && d !== deferred) deferred.promise.then(d.resolve, d.reject);
			// The incoming run can still be pending. A subsequent replacement must reach
			// this deferred too, not just the older waiters to which it forwards its result.
			this.async_deriveds.set(effect, deferred);
		}

		for (const [reaction, record] of batch.records ?? []) {
			if ((reaction.f & BLOCK_EFFECT) === 0) {
				this.records?.get(reaction);
				(this.records ??= new Map()).set(reaction, record);

				// the run moves to this batch
				batch.records?.delete(reaction);
			}
		}

		// Clear them or else those that are still pending might get rejected on discard (after merged-into batch is done).
		// This can happen when batch Y merged into X and Y has a pending boundary and therefore still-pending async deriveds inside.
		batch.async_deriveds.clear();

		// That pending work is this batch's from now on: it decrements this batch's counts (see `increment_pending`),
		// so this batch stays linked until the work is done, and receives the effects that a boundary defers until then
		if (batch.#pending.size > 0) {
			for (const [effect, count] of batch.#pending) {
				this.#pending.set(effect, (this.#pending.get(effect) ?? 0) + count);
			}

			batch.#pending.clear();
		}

		if (batch.#decremented.length > 0) {
			for (const effect of batch.#decremented) {
				this.#decremented.push(effect);
			}

			batch.#decremented.length = 0;
		}

		if (batch.#unprocessed.size > 0) {
			for (const [effect, status] of batch.#unprocessed) {
				this.#add_dirty_effect(effect, status);
			}

			batch.#unprocessed.clear();
		}

		// What the merged batch did on its own (e.g. branches it selected) is obsolete once this batch is
		// done — whether it commits or is discarded (e.g. because of an error)
		const discard = () => batch.discard();
		this.oncommit(discard);
		this.ondiscard(discard);
		batch.merged = this;
		batch.#unlink();
	}

	/**
	 * Note that `effect` needs to be (re-)validated, without downgrading a DIRTY effect to MAYBE_DIRTY
	 * @param {Effect} effect
	 * @param {number} status DIRTY or MAYBE_DIRTY
	 */
	#add_dirty_effect(effect, status) {
		if (status === DIRTY || this.#unprocessed.get(effect) !== DIRTY) {
			this.#unprocessed.set(effect, status);
		}
	}

	/**
	 * @param {Effect[]} effects
	 */
	#defer_effects(effects) {
		for (var i = 0; i < effects.length; i += 1) {
			var effect = effects[i];
			var status = effect.f & (DIRTY | MAYBE_DIRTY);

			if (status !== 0) {
				this.#add_dirty_effect(effect, effect.dv === null ? MAYBE_DIRTY : status);

				// mark as clean so they get scheduled if they depend on pending async state
				set_signal_status(effect, CLEAN);
			}
		}
	}

	/**
	 * Associate a change to a given source with the current
	 * batch, noting its previous and current values (and versions).
	 * The source itself is only updated if this is its latest value, i.e. unless this
	 * is a fork (whose writes only exist in its own view of the world) or a later batch
	 * already wrote to it (e.g. because an async expression resolved in an earlier batch).
	 * @param {Value} source
	 * @param {any} value
	 * @param {boolean} same whether the value equals the real one (it can, if this batch sees another one, see
	 * `internal_set`) — in which case the source isn't updated, and the value gets the same version
	 * @param {boolean} [error] whether the value is an error (thrown when read, see `runtime.js#get`)
	 * @param {Effect[] | null} [updated_during_traversal]
	 */
	capture(source, value, same, error = false, updated_during_traversal = null) {
		var previous = this.previous.get(source);
		var later = later_writer(this, source);

		if (previous === undefined) {
			// the value before this batch's change is the one before the later batch's change, if any
			previous = later?.previous.get(source);

			// (A first value has no value from before it, see `previous`. If the later batch's write is the first value,
			// the value before this batch's write is taken to be that one: in the views of other batches and in
			// teardowns, undoing this write then gives the real value, just like not undoing it would. For plain
			// sources — state proxy keys — `UNINITIALIZED` represents an absent key, which is a valid previous state)
			if (
				previous === undefined &&
				(source.v !== UNINITIALIZED || (source.f & (DERIVED | ASYNC)) === 0)
			) {
				previous = {
					v: source.v,
					wv: source.wv,
					e: (source.f & ERROR_VALUE) !== 0,
					assigned: (source.f & ASSIGNED) !== 0
				};
			}

			if (previous !== undefined) this.previous.set(source, previous);
		}

		if (is_destroying_effect) {
			teardown_write(source);
		} else if (previous !== undefined) {
			teardown_context?.reverted_values.set(source, previous);
			teardown_context?.derived_cache.clear();
		}

		/** @type {BatchValue} */
		var entry = {
			v: value,
			wv: same ? source.wv : increment_write_version(),
			e: error,
			// a write to a derived is an assignment
			assigned: (source.f & DERIVED) !== 0,
			async: (source.f & ASYNC) !== 0
		};

		this.current.set(source, entry);

		if (is_flushing_effects) {
			(captured_writes ??= new Set()).add(source);
		}

		// The active view of the world sees writes made while it's active, even if they don't belong to the batch whose
		// view it is — e.g. those of effects that run while a batch commits, which go to a new batch. (Async results
		// are only captured while no view is active, see `async_derived`)
		batch_values?.set(source, entry);

		// (a write of the real value doesn't allocate a version, but it can still change what the active view holds)
		if (same) invalidate_derived_checks();

		// an assignment replaces the value of a derived that the active view of the world holds
		view_cache?.delete(/** @type {Derived} */ (source));

		// in order, this batch's change comes before that of the later batch, which replaces it (this happens when a
		// result arrives in a batch that committed while it was pending, see `#move_to_front`)
		if (!this.is_fork && later !== null) later.previous.set(source, entry);

		if (!this.is_fork && !same && later === null) {
			apply$1(source, entry);
		}

		// A value that equals the real one, with the same version, changes nothing that reactions
		// could read outside this batch's view — which is revalidated when the batch is processed
		if (!same) {
			seen = null;
			count_deps = 0;
			this.mark(source, DIRTY, updated_during_traversal);
			seen = null;
		}
	}

	deactivate() {
		current_batch = processing_batch = batch_values = view_cache = view_batch = null;
	}

	flush() {
		// flushes can be nested, e.g. if an effect calls `flushSync`
		var context = push_teardown_context(this.previous);

		try {
			this.#process();

			// (the size check avoids allocating an iterator in the common case)
			if (rebases.size > 0) {
				for (const batch of rebases) {
					rebases.delete(batch);

					// the batch is processed again anyway if a flush is queued
					if (batch.linked && !batch.#decrement_queued) {
						batch.#process();
					}
				}
			}
		} finally {
			flush_count = 0;
			last_scheduled_effect = null;
			collected_effects = null;
			legacy_updates = null;

			teardown_context = context.parent;
			this.deactivate();

			if (DEV) {
				for (const source of source_stacks) {
					source.updated = null;
				}

				source_stacks.clear();
			}
		}
	}

	discard() {
		this.#run_callbacks(this.#discard_callbacks);

		for (const deferred of this.async_deriveds.values()) {
			deferred.reject(OBSOLETE);
		}

		this.#unlink();
		this.#deferred?.resolve();
	}

	#commit() {
		return;
	}

	/**
	 * Make this batch's writes the real world, part of every other batch's view (see `#commit`).
	 * If it has pending work it stays linked, coming first from now on (see `#move_to_front`)
	 */
	commit_writes() {
		return;
	}

	/**
	 * @param {Effect} effect
	 */
	increment(effect) {
		return;
	}

	/**
	 * @param {Effect} effect
	 */
	decrement(effect) {
		return;
	}

	/** @param {(batch: Batch) => void} fn */
	oncommit(fn) {
		this.#commit_callbacks.set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}

	/** @param {(batch: Batch) => void} fn */
	ondiscard(fn) {
		this.#discard_callbacks.set(fn, eager_block_writes?.size ? eager_block_writes : null);
	}

	/**
	 * Runs the commit/discard callbacks.
	 * A callback that was added while block effects re-ran eagerly detaches the branches that such a run
	 * deselected (see `flush_queued_effects`). The teardowns it causes see the writes that applied in the
	 * run's view, like they would have during the run: of the values that the current teardown context
	 * reverts, the writes of the effects that ran before the one whose writes caused the run are restored.
	 * Callbacks run untracked, because a batch can commit while an effect runs (e.g. one that calls `flushSync`)
	 * @param {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>} callbacks
	 */
	#run_callbacks(callbacks) {
		untrack(() => {
			for (const [fn, writes] of callbacks) {
				if (writes === null) {
					fn(this);
					continue;
				}

				var context = push_teardown_context();

				for (const [source, write] of writes) {
					if (context.reverted_values.has(source)) context.reverted_values.set(source, write);
				}

				try {
					fn(this);
				} finally {
					teardown_context = context.parent;
				}
			}
		});

		callbacks.clear();
	}

	settled() {
		return (this.#deferred ??= deferred()).promise;
	}

	static ensure() {
		if (current_batch === null) {
			const batch = (current_batch = new Batch());

			if (processing_batch === null && !is_flushing_sync) {
				queue_micro_task(() => {
					if (!batch.started) {
						batch.flush();
					}
				});
			}
		}

		return current_batch;
	}

	/**
	 * Make this the current batch, and its view of the world the active one
	 */
	activate() {
		current_batch = this;
		view_batch = this;

		// Async continuations can create or run reactions in another batch's view without
		// processing it. The next flush must re-validate those reactions in its own view.
		if (last_processed !== this.id) last_processed = null;

		{
			batch_values = view_cache = null;
			return;
		}
	}

	/**
	 * The record of `reaction` in this batch's view of the world, i.e. that of this batch
	 * or of the (earlier) batches whose changes it includes, if any
	 * @param {Reaction} reaction
	 * @returns {BatchRecord | undefined}
	 */
	get_record(reaction) {
		var record = this.records?.get(reaction);
		var i = this.folded.length;

		while (record === undefined && i--) {
			record = this.folded[i].records?.get(reaction);
		}

		return record;
	}

	/**
	 * @param {Value} signal
	 * @param {number} status should be DIRTY or MAYBE_DIRTY
	 * @param {Effect[] | null} [updated_during_traversal]
	 * @returns {void}
	 */
	mark(signal, status, updated_during_traversal = null) {
		var reactions = signal.reactions;
		if (reactions === null) return;

		var runes = is_runes();
		var length = reactions.length;

		count_deps += length;
		// Activate the `seen` Set if we think from the unusually high number of deps that
		// there might be cycles in the graph, to avoid repeated lookups for reactions
		// Example: https://github.com/sveltejs/svelte/issues/16658 has a graph with one source
		// reaching ~10000 distinct deriveds/effects each, resulting in 65 million walks through repeated visits.
		if (count_deps > 100000 && seen === null) seen = new Set();

		if (seen !== null) {
			if (seen.has(signal)) return;
			seen.add(signal);
		}

		for (var i = 0; i < length; i++) {
			var reaction = reactions[i];
			var flags = reaction.f;

			// In legacy mode, skip the current effect to prevent infinite loops
			if (!runes && reaction === active_effect) continue;

			var not_dirty = (flags & DIRTY) === 0;

			if ((flags & DERIVED) !== 0) {
				// don't set a DIRTY reaction to MAYBE_DIRTY
				if (not_dirty) {
					set_signal_status(reaction, status);
				}

				var derived = /** @type {Derived} */ (reaction);

				view_cache?.delete(derived);
				this.mark(derived, MAYBE_DIRTY, updated_during_traversal);
			} else if (not_dirty) {
				var effect = /** @type {Effect} */ (reaction);

				if ((flags & BLOCK_EFFECT) !== 0 && eager_block_effects !== null) {
					// these run right away to find out which branches the rest of the flush must skip
					// (see `flush_queued_effects`); the DOM changes when this batch commits
					set_signal_status(effect, status);
					eager_block_effects.add(effect);
				}

				if (updated_during_traversal !== null) {
					set_signal_status(effect, status);
					updated_during_traversal.push(effect);
				} else {
					// the status is applied when the batch is processed
					this.schedule(effect, status);
				}
			}
		}
	}

	/**
	 * Schedule `effect` to be (re-)validated when this batch is processed. Its status only applies right
	 * away if this is the batch that the current flush processes (next), or if a reaction is running (which
	 * may have read what changed). Otherwise, whether an effect is dirty depends on this batch's view of the
	 * world, so other batches (which may be processed first) mustn't see it: it is kept with this batch until
	 * it is processed, and then checked against the exact versions of its dependencies (i.e. MAYBE_DIRTY)
	 * @param {Effect} effect
	 * @param {number} status DIRTY or MAYBE_DIRTY
	 */
	schedule(effect, status) {
		last_scheduled_effect = effect;

		// While another batch is committed, effects that this batch's writes affect (other than the one
		// that is running, i.e. writing) wait for it to be processed, rather than running as part of that commit.
		// They may still run as part of it (for that batch's reasons) and see the write, so versions decide — unless
		// the effect is running, in which case it would record the version it didn't see (see `update_dependencies`)
		if (view_batch !== null && view_batch !== this && effect !== active_reaction) {
			this.#add_dirty_effect(
				effect,
				(effect.f & REACTION_IS_UPDATING) !== 0 ? status : MAYBE_DIRTY
			);
			return;
		}

		if (processing_batch !== this && active_reaction === null) {
			if (this.prev !== null || this.next !== null || this.is_fork) {
				this.#add_dirty_effect(effect, MAYBE_DIRTY);
				return;
			}

			status = MAYBE_DIRTY;
		}

		this.#add(effect, status);
	}

	/**
	 * @param {Effect} effect
	 * @param {number} status
	 */
	#add(effect, status) {
		// don't set a DIRTY effect to MAYBE_DIRTY
		if ((effect.f & DIRTY) === 0) {
			set_signal_status(effect, status);
		}

		this.#scheduled.push(effect);
	}

	/** @param {boolean} commit whether the effects' runs become global state */
	#release_records(commit = false) {
		var records = this.records;
		if (records === null) return;

		// Release ownership before pruning. Merged runs are retained by the receiving batch
		this.records = null;
		for (const [reaction, record] of records) {
			// A derived's record is a run in this batch's view: it is only the real-world value if its
			// dependencies still hold what it read, which is checked where a record is promoted on read
			// (see `update_derived`) and cannot be checked here. So it is dropped rather than promoted,
			// and its edges are left for its next global run to prune (see `prune_edges`). A destroyed
			// reaction has nothing left to update either
			if ((reaction.f & (DERIVED | DESTROYED)) === 0) {
				// Keep a newer committed async run instead of promoting an outdated record.
				// Otherwise, the effect would rerun and restart its async work in every batch.
				var replaced = (reaction.f & ASYNC) !== 0 && is_outdated(record) && !is_outdated(reaction);

				if (commit && !replaced) {
					promote_record(reaction, record);

					// The committed run is now what applies in the view of every batch without a run of the async
					// effect of its own (typically because the batch committed while its run was pending, inside a
					// pending boundary). Their in-flight runs are superseded: their results would overwrite this one
					// TODO feels pretty hacky and indication of an X-Y problem: This only works because !b.records?.has(reaction)
					// means "this would re-use the real world result, i.e. the one we just committed, so we can reject this old run".
					// This can reject runs too early in pending batches. The superseding batch eventually settles them,
					// but async/if blocks inside pending boundaries should be excluded.
					if ((reaction.f & ASYNC) !== 0) {
						for (let b = first_batch; b !== null; b = b.next) {
							if (b !== this && !b.records?.has(reaction)) {
								b.async_deriveds.get(/** @type {Effect} */ (reaction))?.reject(OBSOLETE);
							}
						}
					}
				}

				prune_edges(reaction);
			}
		}
	}

	/**
	 * A batch that committed while work inside a pending boundary was in flight stays linked, so that the results
	 * arrive in it. Its writes are the real world now, part of every other batch's view, so it comes first from now
	 * on: This ensures logic about who sees what values in intersects/merge/etc work correctly.
	 */
	#move_to_front() {
		return;
	}

	#unlink() {
		// #merge calls #unlink, discard later on does it again - prevent
		// running it multiple times to not corrupt the linked list
		if (!this.linked) return;

		var prev = this.prev;
		var next = this.next;

		if (prev === null) {
			first_batch = next;
		} else {
			prev.next = next;
		}

		if (next === null) {
			last_batch = prev;
		} else {
			next.prev = prev;
		}

		this.linked = false;
		this.#release_records();
	}
}

// TODO Svelte@6 think about removing the callback argument.
/**
 * Called each time a batch has updated the content, before its user effects run, if set. Custom renderers
 * use this to keep the content of crossings that share a container in the order of their host nodes
 * (see `custom-renderer/containers.js`), so that effects never see them in a stale order
 * @type {(() => void) | null}
 */
let before_effects = null;

/**
 * Synchronously flush any pending updates.
 * Returns void if no callback is provided, otherwise returns the result of calling the callback.
 * @template [T=void]
 * @param {(() => T) | undefined} [fn]
 * @returns {T}
 */
function flushSync(fn) {
	var was_flushing_sync = is_flushing_sync;
	// e.g. flushSync during effect flushing phase - we gotta restore the view_batch afterwards in that case
	var previous_view_batch = view_batch !== current_batch ? view_batch : null;
	is_flushing_sync = true;

	try {
		var result;

		if (fn) {
			flushSync(); // flush anything pending through the while loop below

			result = fn();
		}

		while (true) {
			flush_tasks();

			if (current_batch === null) {
				return /** @type {T} */ (result);
			}

			current_batch.flush();
		}
	} finally {
		is_flushing_sync = was_flushing_sync;
		view_batch = previous_view_batch;
	}
}

function infinite_loop_guard() {
	if (DEV) {
		var updates = new Map();

		for (const source of /** @type {Batch} */ (current_batch).current.keys()) {
			for (const [stack, update] of source.updated ?? []) {
				var entry = updates.get(stack);

				if (!entry) {
					entry = { error: update.error, count: 0 };
					updates.set(stack, entry);
				}

				entry.count += update.count;
			}
		}

		for (const update of updates.values()) {
			if (update.error) {
				// eslint-disable-next-line no-console
				console.error(update.error);
			}
		}
	}

	try {
		effect_update_depth_exceeded();
	} catch (error) {
		if (DEV) {
			// stack contains no useful information, replace it
			define_property(error, 'stack', { value: '' });
		}

		// Best effort: invoke the boundary nearest the most recent
		// effect and hope that it's relevant to the infinite loop
		invoke_error_boundary(error, last_scheduled_effect);
	}
}

var is_flushing_effects = false;

/**
 * Sources captured since the last effect in `flush_queued_effects` finished, including
 * writes by its eager block reruns. Nested flushes use their own collector.
 * @type {Set<Value> | null}
 */
var captured_writes = null;

/** @type {Set<Effect> | null} */
let eager_block_effects = null;

/**
 * While block effects re-run eagerly (see `flush_queued_effects`), the writes of the effects that ran before the one
 * whose writes caused the re-runs, which apply in their view (possibly none). `null` otherwise. The branches that
 * these runs select/unskip are only appended (and those they skip detached) when the batch with the writes commits
 * (see `should_defer_append`), and the teardowns that this causes see these writes, too (see `#run_callbacks`)
 * @type {Map<Value, BatchValue> | null}
 */
let eager_block_writes = null;

/**
 * An effect (as opposed to a render effect, which keeps the offscreen content up to date) inside a boundary
 * that is still pending doesn't run when the batch commits. The boundary keeps it until it is revealed,
 * and hands it to the batch that reveals it (see `Boundary#reveal`)
 * TODO I feel like there's probably a less roundabout way to achieve this
 * @param {Effect} effect
 * @returns {boolean} whether the effect was deferred
 */
function defer_if_pending(effect) {
	// A boundary is only pending while its content is new, so an effect that
	// has run before can't be inside one, and we can skip the lookup
	if ((effect.f & (EFFECT | REACTION_RAN)) !== EFFECT) return false;

	for (var boundary = effect.b; boundary !== null; boundary = boundary.parent) {
		if (boundary.is_pending) {
			boundary.defer_effect(effect);
			return true;
		}
	}

	return false;
}

/**
 * `earlier_writes` includes writes from the pre-effect phase. Eager block teardowns
 * revert the running effect's writes, but not these earlier writes.
 * @param {Array<Effect>} effects
 * @param {Map<Value, BatchValue> | null} [earlier_writes]
 * @returns {Map<Value, BatchValue> | null}
 */
function flush_queued_effects(effects, earlier_writes = null) {
	var length = effects.length;
	if (length === 0) return earlier_writes;

	var i = 0;

	while (i < length) {
		var effect = effects[i++];

		if (
			(effect.f & (DESTROYED | INERT)) === 0 &&
			// don't run if already marked for destruction in the next batch
			// (this can happen if an effect writes a value which e.g. makes an if block falsy)
			!current_batch?.is_skipped(effect) &&
			!defer_if_pending(effect) &&
			is_dirty(effect)
		) {
			eager_block_effects = new Set();

			var version = write_version;
			update_effect(effect);

			// Effects with no dependencies or teardown do not get added to the effect tree.
			// Deferred effects (e.g. `$effect(...)`) _are_ added to the tree because we
			// don't know if we need to keep them until they are executed. Doing the check
			// here (rather than in `update_effect`) allows us to skip the work for
			// immediate effects.
			if (
				effect.edges === null &&
				effect.first === null &&
				effect.nodes === null &&
				effect.teardown === null &&
				effect.ac === null
			) {
				// remove this effect from the graph
				unlink_effect(effect);
			}

			// If update_effect() has a flushSync() in it, we may have flushed another flush_queued_effects(),
			// which already handled this logic and did set eager_block_effects to null.
			if (eager_block_effects?.size > 0) {
				// these run because of the writes of the effect, so their teardowns revert those
				var previous_teardown_context = teardown_context;

				// if state was written by an effect before the one that caused the eager
				// block rerun, its writes apply in this view. Deriveds must be evaluated
				// afresh rather than reusing results cached before those writes.
				if (earlier_writes !== null) push_teardown_context(earlier_writes);

				// (a copy, as `earlier_writes` grows while the flush continues)
				var previous_eager_block_writes = eager_block_writes;
				eager_block_writes = new Map(earlier_writes);

				try {
					for (const e of eager_block_effects) {
						// Skip eager effects that have already been unmounted, or that are inside a
						// branch that an earlier eager run (e.g. of an ancestor block) skips
						if ((e.f & (DESTROYED | INERT)) !== 0 || current_batch?.is_skipped(e)) continue;

						// Run effects in order from ancestor to descendant, else we could run into nullpointers
						/** @type {Effect[]} */
						const ordered_effects = [e];
						let ancestor = e.parent;
						while (ancestor !== null) {
							if (eager_block_effects.has(ancestor)) {
								eager_block_effects.delete(ancestor);
								ordered_effects.push(ancestor);
							}
							ancestor = ancestor.parent;
						}

						for (let j = ordered_effects.length - 1; j >= 0; j--) {
							const e = ordered_effects[j];
							// a block run may have skipped/destroyed the branch that a later one is in
							if ((e.f & (DESTROYED | INERT)) !== 0 || current_batch?.is_skipped(e)) continue;
							update_effect(e);
						}
					}
				} finally {
					eager_block_writes = previous_eager_block_writes;
					eager_block_effects?.clear();
					teardown_context = previous_teardown_context;
				}
			}

			// Only visit sources captured by this effect or its eager block reruns.
			// A nested flush may have drained their batch, so use the current entry.
			if (write_version !== version && current_batch !== null && captured_writes !== null) {
				for (const value of captured_writes) {
					var write = current_batch.current.get(value);
					if (write !== undefined && write.wv > version) {
						(earlier_writes ??= new Map()).set(value, write);
					}
				}
			}
		}

		captured_writes?.clear();
	}

	eager_block_effects = null;
	return earlier_writes;
}

/**
 * The next batch after `batch` that wrote `source`, if any. Its write comes after one of `batch` in order, so
 * that one isn't the real-world value. Forks are skipped: their writes only exist in their own view of the world
 * @param {Batch} batch
 * @param {Value} source
 */
function later_writer(batch, source) {
	var later = batch.next;

	while (later !== null && (later.is_fork || !later.current.has(source))) {
		later = later.next;
	}

	return later;
}

/**
 * Make a write the real-world value of `source`. A write to a derived is an assignment, whose
 * value holds until one of the derived's dependencies is written after it (see `changed_since`)
 * @param {Value} source
 * @param {BatchValue} entry
 */
function apply$1(source, entry) {
	// Fork commits apply existing versions, rather than allocating new ones.
	invalidate_derived_checks();
	source.v = entry.v;
	source.wv = entry.wv;
	source.f = entry.e ? source.f | ERROR_VALUE : source.f & ~ERROR_VALUE;

	if ((source.f & DERIVED) !== 0) {
		source.f |= ASSIGNED;
		update_derived_status(/** @type {Derived} */ (source));
	}
}

/**
 * Run `fn` with the real world (i.e. the latest values) as the active view, regardless of which batch is active
 * @param {() => void} fn
 */
function in_real_world(fn) {
	var previous_batch_values = batch_values;
	var previous_view_cache = view_cache;
	var previous_view_batch = view_batch;

	// the real world doesn't belong to a batch, so what runs in it doesn't touch the active batch's records
	batch_values = view_cache = view_batch = null;

	try {
		fn();
	} finally {
		batch_values = previous_batch_values;
		view_cache = previous_view_cache;
		view_batch = previous_view_batch;
	}
}

/**
 * Mark all the effects inside a skipped branch CLEAN, so that they can be correctly
 * rescheduled later (if the branch survives, its effects are re-validated, see `unskip_effect`)
 * @param {Effect} effect
 * @param {boolean} force reset even clean branches following an error
 */
function reset_branch(effect, force = false) {
	// clean branch = nothing dirty inside, no need to traverse further
	if (!force && (effect.f & BRANCH_EFFECT) !== 0 && (effect.f & CLEAN) !== 0) {
		return;
	}

	set_signal_status(effect, CLEAN);

	var e = effect.first;
	while (e !== null) {
		reset_branch(e, force);
		e = e.next;
	}
}

/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Reaction, Value } from '#client' */

/**
 * @template {Value} T
 * @param {T} source
 * @param {string} label
 * @returns {T}
 */
function tag(source, label) {
	source.label = label;
	tag_proxy(source.v, label);

	return source;
}

/**
 * @param {unknown} value
 * @param {string} label
 */
function tag_proxy(value, label) {
	/** @type {((label: string) => void) | undefined} */
	var update_path;

	try {
		// @ts-expect-error
		update_path = value?.[PROXY_PATH_SYMBOL];
	} catch {
		// Opaque values such as revoked Proxies cannot be labelled.
		return value;
	}

	update_path?.call(value, label);
	return value;
}

/** @import { Derived, Effect, Source, Value } from '#client' */

/** @type {Set<Effect>} */
let eager_effects = new Set();

/**
 * @param {Set<any>} v
 */
function set_eager_effects(v) {
	eager_effects = v;
}

let eager_effects_deferred = 0;

function defer_eager_effects() {
	eager_effects_deferred++;
}

function flush_deferred_eager_effects() {
	if (--eager_effects_deferred === 0 && eager_effects.size > 0) {
		flush_eager_effects();
	}
}

/**
 * @template V
 * @param {V} v
 * @param {Error | null} [stack]
 * @returns {Source<V>}
 */
// TODO rename this to `state` throughout the codebase
function source(v, stack) {
	/** @type {Source<V>} */
	var signal = {
		f: 0,
		v,
		reactions: null,
		equals: equals$1,
		rv: 0,
		wv: 0
	};

	if (DEV && tracing_mode_flag) {
		signal.created = stack ?? get_error('created at');
		signal.updated = null;
		signal.set_during_effect = false;
		signal.trace = null;
	}

	return signal;
}

/**
 * @template V
 * @param {V} v
 * @param {Error | null} [stack]
 */
/*#__NO_SIDE_EFFECTS__*/
function state(v, stack) {
	const s = source(v, stack);

	push_reaction_value(s);

	return s;
}

/**
 * @template V
 * @param {V} initial_value
 * @param {boolean} [immutable]
 * @returns {Source<V>}
 */
/*#__NO_SIDE_EFFECTS__*/
function mutable_source(initial_value, immutable = false, trackable = true) {
	const s = source(initial_value);
	if (!immutable) {
		s.equals = safe_equals;
	}

	// bind the signal to the component context, in case we need to
	// track updates to trigger beforeUpdate/afterUpdate callbacks
	if (legacy_mode_flag && trackable && component_context !== null && component_context.l !== null) {
		(component_context.l.s ??= []).push(s);
	}

	return s;
}

/**
 * Throws if `source` cannot be written to in the current reaction. Called by `set`, and by
 * objects like `SvelteMap` that must check before changing data of their own — those then
 * write the rest of their sources with `unchecked_set`, so that they either change
 * entirely or not at all
 * @param {Value} source
 */
function check_mutation(source) {
	if (
		active_reaction !== null &&
		// since we are untracking the function inside `$inspect.with` we need to add this check
		// to ensure we error if state is set inside an inspect effect
		(!untracking || (active_reaction.f & EAGER_EFFECT) !== 0) &&
		is_runes() &&
		(active_reaction.f & (DERIVED | BLOCK_EFFECT | ASYNC | EAGER_EFFECT)) !== 0 &&
		(current_sources === null || !current_sources.has(source))
	) {
		state_unsafe_mutation();
	}
}

/**
 * @template V
 * @param {Value<V>} source
 * @param {V} value
 * @param {boolean} [should_proxy]
 * @returns {V}
 */
function set(source, value, should_proxy = false) {
	check_mutation(source);
	return unchecked_set(source, value, should_proxy);
}

/**
 * Like `set`, but without `check_mutation`. Only use this after checking a source that
 * belongs to the same object (such as its version)
 * TOOD 6.0 many calls to `unchecked_set` could be `internal_set`, once we
 * get rid of `legacy_updates`
 * @template V
 * @param {Value<V>} source
 * @param {V} value
 * @param {boolean} [should_proxy]
 * @returns {V}
 */
function unchecked_set(source, value, should_proxy = false) {
	let new_value = should_proxy ? proxy(value) : value;

	if (DEV) {
		tag_proxy(new_value, /** @type {string} */ (source.label));
	}

	return internal_set(source, new_value, legacy_updates);
}

/**
 * @template V
 * @param {Value<V>} source
 * @param {V} value
 * @param {Effect[] | null} [updated_during_traversal]
 * @returns {V}
 */
function internal_set(source, value, updated_during_traversal = null) {
	var same = source.equals(value) && (source.f & ERROR_VALUE) === 0;
	var entry = batch_values?.get(source);

	// A value that equals the real one may still overwrite a different value in the active view.
	if (!same || (entry !== undefined && (entry.e || !source.equals.call(entry, value)))) {
		var batch = Batch.ensure();

		// If we are assigning to a dirty derived we eagerly execute it to track the dependencies. (Not if
		// it's assigned already: it tracks them, and its flags don't tell whether the assignment still holds,
		// which is what other views see when they undo this one — see `is_dirty`)
		if ((source.f & (DERIVED | DIRTY | ASSIGNED)) === (DERIVED | DIRTY)) {
			execute_derived(/** @type {Derived} */ (source));
		}

		batch.capture(source, value, same, false, updated_during_traversal);

		if (DEV) {
			if (active_effect !== null) {
				source.updated ??= new Map();
				source_stacks.add(source);

				// For performance reasons, when not using $inspect.trace, we only start collecting stack traces
				// after the same source has been updated more than 5 times in the same flush cycle.
				const count = (source.updated.get('')?.count ?? 0) + 1;
				source.updated.set('', { error: /** @type {any} */ (null), count });

				if (count > 5) {
					const error = get_error('updated at');

					if (error !== null) {
						let entry = source.updated.get(error.stack);

						if (!entry) {
							entry = { error, count: 0 };
							source.updated.set(error.stack, entry);
						}

						entry.count++;
					}
				}
			}

			if (active_effect !== null) {
				source.set_during_effect = true;
			}
		}

		// It's possible that the current reaction might not have up-to-date dependencies
		// whilst it's actively running. So in the case of ensuring it registers the reaction
		// properly for itself, we need to ensure the current effect actually gets
		// scheduled. i.e: `$effect(() => x++)`
		if (
			is_runes() &&
			active_effect !== null &&
			(active_effect.f & CLEAN) !== 0 &&
			(active_effect.f & (BRANCH_EFFECT | ROOT_EFFECT)) === 0
		) {
			if (untracked_writes === null) {
				set_untracked_writes([source]);
			} else {
				untracked_writes.push(source);
			}
		}
	} else if (is_destroying_effect) {
		// not a change, but the teardown no longer sees a reverted value
		teardown_write(source);
	}

	return value;
}

function flush_eager_effects() {
	// eager effects run in the real world, not in the view of a batch
	in_real_world(run_eager_effects);
}

function run_eager_effects() {
	for (const effect of eager_effects) {
		// Mark clean inspect-effects as maybe dirty and then check their dirtiness
		// instead of just updating the effects - this way we avoid overfiring.
		if ((effect.f & CLEAN) !== 0) {
			set_signal_status(effect, MAYBE_DIRTY);
		}

		let dirty;

		try {
			dirty = is_dirty(effect);
		} catch {
			// Dirty-checking can evaluate derived dependencies and throw in cases where
			// parent effects are about to destroy this eager effect. Run the effect so
			// its own error handling can deal with transient failures.
			dirty = true;
		}

		if (dirty) {
			update_effect(effect);
		}
	}

	eager_effects.clear();
}

/**
 * Like `increment`, but without `check_mutation` — see `unchecked_set`
 * @param {Source<number>} source
 */
function unchecked_increment(source) {
	unchecked_set(source, source.v + 1);
}

/** @import { Source } from '#client' */

// TODO move all regexes into shared module?
const regex_is_valid_identifier = /^[a-zA-Z_$][a-zA-Z_$0-9]*$/;

/**
 * The value of a source in the active batch (which inside a fork differs from `source.v`)
 * @template T
 * @param {Source<T>} source
 * @returns {T}
 */
function batch_value(source) {
	return (batch_values?.get(source) ?? source).v;
}

/**
 * What `get(source)` returns, without tracking it: a teardown sees the value from before the flush
 * @template T
 * @param {Source<T>} source
 * @returns {T}
 */
function observed_value(source) {
	var entry =
		is_destroying_effect && source.wv <= teardown_version
			? teardown_context?.reverted_values.get(source)
			: undefined;

	return (entry ?? batch_values?.get(source) ?? source).v;
}

/**
 * @template T
 * @param {T} value
 * @returns {T}
 */
function proxy(value) {
	// if non-proxyable, a component instance, or already a proxy, return `value`
	if (
		typeof value !== 'object' ||
		value === null ||
		STATE_SYMBOL in value ||
		COMPONENT_SYMBOL in value
	) {
		return value;
	}

	const prototype = get_prototype_of(value);

	if (prototype !== object_prototype && prototype !== array_prototype) {
		return value;
	}

	/** @type {Map<any, Source<any>>} */
	var sources = new Map();
	var is_proxied_array = is_array(value);
	var version = state(0);

	var stack = DEV && tracing_mode_flag ? get_error('created at') : null;
	var parent_version = update_version;

	/**
	 * Executes the proxy in the context of the reaction it was originally created in, if any
	 * @template T
	 * @param {() => T} fn
	 */
	var with_parent = (fn) => {
		if (update_version === parent_version) {
			return fn();
		}

		// child source is being created after the initial proxy —
		// prevent it from being associated with the current reaction
		var reaction = active_reaction;
		var version = update_version;

		set_active_reaction(null);
		set_update_version(parent_version);

		var result = fn();

		set_active_reaction(reaction);
		set_update_version(version);

		return result;
	};

	if (is_proxied_array) {
		// We need to create the length source eagerly to ensure that
		// mutations to the array are properly synced with our proxy
		sources.set('length', state(/** @type {any[]} */ (value).length, stack));
		if (DEV) {
			value = /** @type {any} */ (inspectable_array(/** @type {any[]} */ (value)));
		}
	}

	/** Used in dev for $inspect.trace() */
	var path = '';
	let updating = false;
	/** @param {string} new_path */
	function update_path(new_path) {
		if (updating) return;
		updating = true;
		path = new_path;

		tag(version, `${path} version`);

		// rename all child sources and child proxies
		for (const [prop, source] of sources) {
			tag(source, get_label(path, prop));
		}
		updating = false;
	}

	/**
	 * Preserve an untouched property's value before mutating it, even if it cannot be proxied.
	 * @param {string | symbol} prop
	 * @param {PropertyDescriptor | undefined} descriptor
	 */
	var initial_source = (prop, descriptor) =>
		with_parent(() => {
			var value = descriptor?.writable ? descriptor.value : UNINITIALIZED;
			var s = state(value, stack);

			try {
				s.v = proxy(value);
			} catch {
				// An opaque old value (e.g. a revoked Proxy) must not prevent replacing or deleting it.
			}

			if (DEV) {
				tag(s, get_label(path, prop));
			}

			return s;
		});

	return new Proxy(/** @type {any} */ (value), {
		defineProperty(_, prop, descriptor) {
			if (
				!('value' in descriptor) ||
				descriptor.configurable === false ||
				descriptor.enumerable === false ||
				descriptor.writable === false
			) {
				// we disallow non-basic descriptors, because unless they are applied to the
				// target object — which we avoid, so that state can be forked — we will run
				// afoul of the various invariants
				// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/getOwnPropertyDescriptor#invariants
				state_descriptors_fixed();
			}

			check_mutation(version);

			var s = sources.get(prop);
			if (s === undefined) {
				with_parent(() => {
					var s = state(descriptor.value, stack);
					sources.set(prop, s);
					if (DEV && typeof prop === 'string') {
						tag(s, get_label(path, prop));
					}
					return s;
				});
			} else {
				unchecked_set(s, descriptor.value, true);
			}

			return true;
		},

		deleteProperty(target, prop) {
			check_mutation(version);

			var s = sources.get(prop);

			if (s === undefined && prop in target) {
				s = initial_source(prop, get_descriptor(target, prop));
				sources.set(prop, s);
			}

			if (s !== undefined) {
				unchecked_set(s, UNINITIALIZED);
				unchecked_increment(version);
			}

			return true;
		},

		get(target, prop, receiver) {
			if (prop === STATE_SYMBOL) {
				return value;
			}

			if (DEV && prop === PROXY_PATH_SYMBOL) {
				return update_path;
			}

			var s = sources.get(prop);
			var exists = prop in target;

			// create a source, but only if it's an own property and not a prototype property
			if (s === undefined && (!exists || get_descriptor(target, prop)?.writable)) {
				s = with_parent(() => {
					var p = proxy(exists ? target[prop] : UNINITIALIZED);
					var s = state(p, stack);

					if (DEV) {
						tag(s, get_label(path, prop));
					}

					return s;
				});

				sources.set(prop, s);
			}

			if (s !== undefined) {
				var v = get$1(s);
				return v === UNINITIALIZED ? undefined : v;
			}

			return Reflect.get(target, prop, receiver);
		},

		getOwnPropertyDescriptor(target, prop) {
			this.has?.(target, prop);

			var descriptor = Reflect.getOwnPropertyDescriptor(target, prop);
			var s = sources.get(prop);

			if (s !== undefined) {
				var value = get$1(s);

				if (value === UNINITIALIZED) {
					return undefined;
				}

				if (descriptor && 'value' in descriptor) {
					descriptor.value = value;
				} else {
					return {
						enumerable: true,
						configurable: true,
						value,
						writable: true
					};
				}
			}

			return descriptor;
		},

		has(target, prop) {
			if (prop === STATE_SYMBOL) {
				return true;
			}

			var s = sources.get(prop);
			var has = s === undefined && Reflect.has(target, prop);

			if (
				s !== undefined ||
				((active_effect !== null || active_reaction !== null) &&
					(!has || get_descriptor(target, prop)?.writable))
			) {
				if (s === undefined) {
					s = with_parent(() => {
						var p = has ? proxy(target[prop]) : UNINITIALIZED;
						var s = state(p, stack);

						if (DEV) {
							tag(s, get_label(path, prop));
						}

						return s;
					});

					sources.set(prop, s);
				}

				var value = get$1(s);
				return value !== UNINITIALIZED;
			}

			return has;
		},

		set(target, prop, value, receiver) {
			check_mutation(version);

			var s = sources.get(prop);
			var has = prop in target;

			// variable.length = value -> clear all signals with index >= value
			if (is_proxied_array && prop === 'length') {
				for (var i = value; i < batch_value(/** @type {Source<number>} */ (s)); i += 1) {
					var other_s = sources.get(i + '');
					if (other_s === undefined && i in target) {
						// Keep the original value available to other batches and discarded forks.
						other_s = initial_source(i + '', get_descriptor(target, i));
						sources.set(i + '', other_s);
					}

					if (other_s !== undefined) {
						unchecked_set(other_s, UNINITIALIZED);
					}
				}
			}

			var descriptor = get_descriptor(target, prop);

			// If we haven't yet created a source for this property, we need to ensure
			// we do so otherwise if we read it later, then the write won't be tracked and
			// the heuristics of effects will be different vs if we had read the proxied
			// object property before writing to that property.
			if (s === undefined) {
				if (!has || descriptor?.writable) {
					s = initial_source(prop, descriptor);
					unchecked_set(s, proxy(value));

					sources.set(prop, s);
				}
			} else {
				has = batch_value(s) !== UNINITIALIZED;

				var p = with_parent(() => proxy(value));
				unchecked_set(s, p);
			}

			// Set the new value before updating any signals so that any listeners get the new value
			if (descriptor?.set) {
				descriptor.set.call(receiver, value);
			}

			if (!has) {
				// If we have mutated an array directly, we might need to
				// signal that length has also changed. Do it before updating metadata
				// to ensure that iterating over the array as a result of a metadata update
				// will not cause the length to be out of sync.
				if (is_proxied_array && typeof prop === 'string') {
					var ls = /** @type {Source<number>} */ (sources.get('length'));
					var n = Number(prop);

					if (Number.isInteger(n) && n >= batch_value(ls)) {
						unchecked_set(ls, n + 1);
					}
				}

				unchecked_increment(version);
			}

			return true;
		},

		ownKeys(target) {
			get$1(version);

			var own_keys = Reflect.ownKeys(target).filter((key) => {
				var source = sources.get(key);
				return source === undefined || observed_value(source) !== UNINITIALIZED;
			});

			for (var [key, source] of sources) {
				if (observed_value(source) !== UNINITIALIZED && !(key in target)) {
					own_keys.push(key);
				}
			}

			return own_keys;
		},

		setPrototypeOf() {
			state_prototype_fixed();
		}
	});
}

/**
 * @param {string} path
 * @param {string | symbol} prop
 */
function get_label(path, prop) {
	if (typeof prop === 'symbol') return `${path}[Symbol(${prop.description ?? ''})]`;
	if (regex_is_valid_identifier.test(prop)) return `${path}.${prop}`;
	return /^\d+$/.test(prop) ? `${path}[${prop}]` : `${path}['${prop}']`;
}

/**
 * @param {any} value
 */
function get_proxied_value(value) {
	try {
		if (value !== null && typeof value === 'object' && STATE_SYMBOL in value) {
			return value[STATE_SYMBOL];
		}
	} catch {
		// the above if check can throw an error if the value in question
		// is the contentWindow of an iframe on another domain, in which
		// case we want to just return the value (because it's definitely
		// not a proxied value) so we don't break any JavaScript interacting
		// with that iframe (such as various payment companies client side
		// JavaScript libraries interacting with their iframes on the same
		// domain)
	}

	return value;
}

/**
 * @param {any} a
 * @param {any} b
 */
function is(a, b) {
	return Object.is(get_proxied_value(a), get_proxied_value(b));
}

const ARRAY_MUTATING_METHODS = new Set([
	'copyWithin',
	'fill',
	'pop',
	'push',
	'reverse',
	'shift',
	'sort',
	'splice',
	'unshift'
]);

/**
 * Wrap array mutating methods so $inspect is triggered only once and
 * to prevent logging an array in intermediate state (e.g. with an empty slot)
 * @param {any[]} array
 */
function inspectable_array(array) {
	return new Proxy(array, {
		get(target, prop, receiver) {
			var value = Reflect.get(target, prop, receiver);
			if (!ARRAY_MUTATING_METHODS.has(/** @type {string} */ (prop))) {
				return value;
			}

			/**
			 * @this {any[]}
			 * @param {any[]} args
			 */
			return function (...args) {
				defer_eager_effects();
				try {
					return value.apply(this, args);
				} finally {
					flush_deferred_eager_effects();
				}
			};
		}
	});
}

function init_array_prototype_warnings() {
	const array_prototype = Array.prototype;
	// The REPL ends up here over and over, and this prevents it from adding more and more patches
	// of the same kind to the prototype, which would slow down everything over time.
	// @ts-expect-error
	const cleanup = Array.__svelte_cleanup;
	if (cleanup) {
		cleanup();
	}

	const { indexOf, lastIndexOf, includes } = array_prototype;

	array_prototype.indexOf = function (item, from_index) {
		const index = indexOf.call(this, item, from_index);

		if (index === -1) {
			for (let i = from_index ?? 0; i < this.length; i += 1) {
				if (get_proxied_value(this[i]) === item) {
					state_proxy_equality_mismatch('array.indexOf(...)');
					break;
				}
			}
		}

		return index;
	};

	array_prototype.lastIndexOf = function (item, from_index) {
		// we need to specify this.length - 1 because it's probably using something like
		// `arguments` inside so passing undefined is different from not passing anything
		const index = lastIndexOf.call(this, item, from_index ?? this.length - 1);

		if (index === -1) {
			for (let i = 0; i <= (from_index ?? this.length - 1); i += 1) {
				if (get_proxied_value(this[i]) === item) {
					state_proxy_equality_mismatch('array.lastIndexOf(...)');
					break;
				}
			}
		}

		return index;
	};

	array_prototype.includes = function (item, from_index) {
		const has = includes.call(this, item, from_index);

		if (!has) {
			for (let i = 0; i < this.length; i += 1) {
				if (get_proxied_value(this[i]) === item) {
					state_proxy_equality_mismatch('array.includes(...)');
					break;
				}
			}
		}

		return has;
	};

	// @ts-expect-error
	Array.__svelte_cleanup = () => {
		array_prototype.indexOf = indexOf;
		array_prototype.lastIndexOf = lastIndexOf;
		array_prototype.includes = includes;
	};
}

/**
 * @param {any} a
 * @param {any} b
 * @param {boolean} equal
 * @returns {boolean}
 */
function strict_equals(a, b, equal = true) {
	// try-catch needed because this tries to read properties of `a` and `b`,
	// which could be disallowed for example in a secure context
	try {
		if ((a === b) !== (get_proxied_value(a) === get_proxied_value(b))) {
			state_proxy_equality_mismatch(equal ? '===' : '!==');
		}
	} catch {}

	return (a === b) === equal;
}

/**
 * @param {any} a
 * @param {any} b
 * @param {boolean} equal
 * @returns {boolean}
 */
function equals(a, b, equal = true) {
	if ((a == b) !== (get_proxied_value(a) == get_proxied_value(b))) {
		state_proxy_equality_mismatch(equal ? '==' : '!=');
	}

	return (a == b) === equal;
}

/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../custom-renderer/types.js' */

// export these for reference in the compiled code, making global name deduplication unnecessary
/** @type {Window} */
var $window;

/** @type {boolean} */
var is_firefox;

// If the side-effect import was removed by a bundler, report why DOM traversal cannot work.
/** @type {() => Node | null} */
var first_child_getter = invalid_bundler_config;
/** @type {() => Node | null} */
var next_sibling_getter = invalid_bundler_config;

/**
 * Initialize these lazily to avoid issues when using the runtime in a server context
 * where these globals are not available while avoiding a separate server entry point
 */
function init_operations() {
	if ($window !== undefined) {
		return;
	}

	$window = window;

	var element_prototype = Element.prototype;
	var node_prototype = Node.prototype;
	var text_prototype = Text.prototype;

	// @ts-ignore
	first_child_getter = get_descriptor(node_prototype, 'firstChild').get;
	// @ts-ignore
	next_sibling_getter = get_descriptor(node_prototype, 'nextSibling').get;

	if (is_extensible(element_prototype)) {
		// the following assignments improve perf of lookups on DOM nodes
		/** @type {any} */ (element_prototype)[CLASS_CACHE] = undefined;
		/** @type {any} */ (element_prototype)[ATTRIBUTES_CACHE] = null;
		/** @type {any} */ (element_prototype)[STYLE_CACHE] = undefined;
		// @ts-expect-error
		element_prototype.__e = undefined;
	}

	if (is_extensible(text_prototype)) {
		/** @type {any} */ (text_prototype)[TEXT_CACHE] = undefined;
	}

	if (DEV) {
		is_firefox = /Firefox/.test(navigator.userAgent);

		define_property(element_prototype, '__svelte_meta', {
			value: null,
			enumerable: false,
			writable: true,
			configurable: true
		});

		init_array_prototype_warnings();
	}
}

/**
 * Creates a text node with the given content. To mark a position, use `create_anchor` instead,
 * and to create an empty text node while hydrating, use `create_hydration_text`
 * @param {string} value
 * @returns {Text}
 */
function create_text(value) {
	return document.createTextNode(value);
}

/**
 * Creates a node that only marks a position. In the DOM this is an empty text node; with a
 * custom renderer it's an empty comment, so that renderers can treat every comment as
 * plumbing and every text node as content
 * @returns {Text}
 */
function create_anchor() {
	return document.createTextNode('');
}

/**
 * @template {Node} N
 * @param {N} node
 */
/*@__NO_SIDE_EFFECTS__*/
function get_first_child(node) {
	return /** @type {TemplateNode | null} */ (first_child_getter.call(node));
}

/**
 * @template {Node} N
 * @param {N} node
 */
/*@__NO_SIDE_EFFECTS__*/
function get_next_sibling(node) {
	return /** @type {TemplateNode | null} */ (next_sibling_getter.call(node));
}

/**
 * Don't mark this as side-effect-free, hydration needs to walk all nodes
 * @template {Node} N
 * @param {N} node
 * @param {boolean} is_text
 * @returns {TemplateNode | null}
 */
function child(node, is_text) {
	{
		return get_first_child(node);
	}
}

/**
 * Don't mark this as side-effect-free, hydration needs to walk all nodes
 * @param {TemplateNode} node
 * @param {boolean} [is_text]
 * @returns {TemplateNode | null}
 */
function first_child(node, is_text = false) {
	{
		var first = get_first_child(node);

		// TODO prevent user comments with the empty string when preserveComments is true
		if (is_comment(first) && get_node_value(first) === '') return get_next_sibling(first);

		return first;
	}
}

/**
 * `child`, for the very common case of an element with exactly one child. Resetting the
 * hydration cursor is part of the same step, so the compiler doesn't have to emit a
 * separate `reset` call for every `<p>{text}</p>` in an app.
 * Don't mark this as side-effect-free, hydration needs to walk all nodes
 * @param {TemplateNode} node
 * @param {boolean} [is_text]
 * @returns {TemplateNode | null}
 */
function only_child(node, is_text = false) {
	{
		return get_first_child(node);
	}
}

/**
 * Don't mark this as side-effect-free, hydration needs to walk all nodes
 * @param {TemplateNode} node
 * @param {number} count
 * @param {boolean} is_text
 * @returns {TemplateNode | null}
 */
function sibling(node, count = 1, is_text = false) {
	let next_sibling = node;

	while (count--) {
		next_sibling = /** @type {TemplateNode} */ (get_next_sibling(next_sibling));
	}

	{
		return next_sibling;
	}
}

/**
 * @template {Node} N
 * @param {N} node
 * @returns {void}
 */
function clear_text_content(node) {
	node.textContent = '';
}

/**
 * Returns `true` if we're updating the current block, for example `condition` in
 * an `{#if condition}` block just changed. In this case, the branch should be
 * appended (or removed) at the same time as other updates within the
 * current `<svelte:boundary>`
 */
function should_defer_append() {
	if (eager_block_writes === null) return false;

	var flags = /** @type {Effect} */ (active_effect).f;
	return (flags & REACTION_RAN) !== 0;
}

/**
 * Branching here is intentional and load-bearing for perf. `createElement(tag)`
 * hits a fast path in Blink that `createElementNS(NAMESPACE_HTML, tag)` doesn't,
 * and passing an explicit `undefined` as the trailing options arg measurably
 * slows both APIs. Funnelling every case through a single `createElementNS(ns,
 * tag, options)` call would be smaller but slower on the HTML path.
 *
 * @template {keyof HTMLElementTagNameMap | string} T
 * @param {T} tag
 * @param {string} [namespace]
 * @param {string} [is]
 * @returns {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element}
 */
function create_element(tag, namespace, is) {

	if (namespace == null || namespace === NAMESPACE_HTML) {
		return /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */ (
			is ? document.createElement(tag, { is }) : document.createElement(tag)
		);
	}

	return /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */ (
		is ? document.createElementNS(namespace, tag, { is }) : document.createElementNS(namespace, tag)
	);
}

function create_fragment() {
	return document.createDocumentFragment();
}

/**
 * @param {string} data
 * @returns
 */
function create_comment(data = '') {
	return document.createComment(data);
}

/**
 * @param {Element} element
 * @param {string} key
 * @param {string} value
 * @returns
 */
function set_attribute$1(element, key, value = '') {
	if (key.startsWith('xlink:')) {
		element.setAttributeNS('http://www.w3.org/1999/xlink', key, value);
		return;
	}
	return element.setAttribute(key, value);
}

/**
 * @param {TemplateNode | null} node
 * @returns {node is Comment}
 */
function is_comment(node) {
	return node instanceof Comment;
}

/**
 * @param {Node | null | undefined} node
 */
function node_type(node) {
	if (node == null) return undefined;
	return node.nodeType;
}

/**
 * @param {Node} node
 * @returns {string}
 */
function node_name(node) {
	return node.nodeName;
}

/**
 * @param {Node} node
 * @returns {TemplateNode | null}
 */
function get_last_child(node) {
	return /** @type {TemplateNode | null} */ (node.lastChild);
}

/**
 * @param {Node} node
 * @returns {TemplateNode | null}
 */
function get_parent_node(node) {
	return /** @type {TemplateNode | null} */ (node.parentNode);
}

/**
 * @param {Node} parent
 * @param {Node} child
 * @returns {Node}
 */
function append_child(parent, child) {
	return parent.appendChild(child);
}

/**
 * Insert `new_node` before `ref_node` (equivalent to `ref_node.before(new_node)`)
 * @param {ChildNode} ref_node
 * @param {Node} new_node
 */
function insert_before(ref_node, new_node) {
	ref_node.before(new_node);
}

/**
 * @param {ChildNode} node
 */
function remove_node(node) {
	node.remove();
}

/**
 * @param {Node} parent
 * @param {ChildNode} child
 * @returns {ChildNode}
 */
function remove_child(parent, child) {
	return /** @type {ChildNode} */ (parent.removeChild(child));
}

/**
 * @param {Node} node
 * @param {string} value
 */
function set_node_value(node, value) {
	node.nodeValue = value;
}

/**
 * @param {Node} node
 * @returns {string | null}
 */
function get_node_value(node) {
	return node.nodeValue;
}

/**
 * @param {Element} element
 * @param {string} name
 * @returns {string | null}
 */
function get_attribute(element, name) {
	return element.getAttribute(name);
}

/**
 * @param {Element} element
 * @param {string} name
 */
function remove_attribute(element, name) {
	element.removeAttribute(name);
}

/**
 * @param {Element} element
 * @param {string} name
 * @returns {boolean}
 */
function has_attribute(element, name) {
	return element.hasAttribute(name);
}

/**
 * @param {Element} element
 * @param {string} value
 */
function set_inner_html(element, value) {
	element.innerHTML = value;
}

/**
 * @param {Node} node
 * @param {boolean} deep
 * @returns {Node}
 */
function import_node(node, deep) {
	return document.importNode(node, deep);
}

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {EventListenerOrEventListenerObject} handler
 * @param {boolean | AddEventListenerOptions} [options]
 */
function add_event_listener(target, type, handler, options) {
	target.addEventListener(type, handler, options);
}

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {EventListenerOrEventListenerObject} handler
 * @param {boolean | EventListenerOptions} [options]
 */
function remove_event_listener(target, type, handler, options) {
	target.removeEventListener(type, handler, options);
}

/**
 * @param {HTMLElement} element
 * @param {string} property
 * @param {string} value
 * @param {string} [priority]
 */
function style_set_property(element, property, value, priority) {
	// custom renderers never get here: `set_style` and `css_props` set the whole attribute instead
	element.style.setProperty(property, value, priority);
}

/**
 * @param {HTMLElement} element
 * @param {string} property
 */
function style_remove_property(element, property) {
	// custom renderers never get here: `set_style` and `css_props` set the whole attribute instead
	element.style.removeProperty(property);
}

/**
 * @param {HTMLElement} element
 * @param {string} value
 */
function set_css_text(element, value) {
	element.style.cssText = value;
}

/**
 * @param {Element} element
 * @param {string} name
 * @param {boolean} force
 */
function class_list_toggle(element, name, force) {
	// custom renderers never get here: `set_class` sets the whole attribute instead
	element.classList.toggle(name, force);
}

/** @import { Effect } from '#client' */
/** @import { Boundary } from './dom/blocks/boundary.js' */

const adjustments = new WeakMap();

/**
 * @param {unknown} error
 */
function handle_error(error) {
	var effect = active_effect;

	// for unowned deriveds, don't throw until we read the value (the error becomes their value)
	if (effect === null) {
		return error;
	}

	if (DEV && error instanceof Error && !adjustments.has(error)) {
		adjustments.set(error, get_adjustments(error, effect));
	}

	// if the error occurred while creating this subtree, we let it
	// bubble up until it hits a boundary that can handle it, unless
	// it's an $effect in which case it doesn't run immediately
	if ((effect.f & REACTION_RAN) === 0 && (effect.f & EFFECT) === 0) {
		if (DEV && !effect.parent && error instanceof Error) {
			apply_adjustments(error);
		}

		throw error;
	}

	// otherwise we bubble up the effect tree ourselves
	invoke_error_boundary(error, effect);
}

/**
 * @param {unknown} error
 * @param {Effect | null} effect
 */
function invoke_error_boundary(error, effect) {
	if (error === HYDRATION_ERROR) {
		throw error;
	}

	if (effect !== null && (effect.f & DESTROYED) !== 0) {
		return;
	}

	while (effect !== null) {
		// Skip boundaries that are destroyed/destroying and cannot meaningfully handle the error.
		if ((effect.f & BOUNDARY_EFFECT) !== 0 && (effect.f & (DESTROYED | DESTROYING)) === 0) {
			if ((effect.f & REACTION_RAN) === 0) {
				// we are still creating the boundary effect
				throw error;
			}

			try {
				/** @type {Boundary} */ (effect.b).error(error);
				return;
			} catch (e) {
				error = e;
			}
		}

		effect = effect.parent;
	}

	if (DEV && error instanceof Error) {
		apply_adjustments(error);
	}

	throw error;
}

/**
 * Add useful information to the error message/stack in development
 * @param {Error} error
 * @param {Effect} effect
 */
function get_adjustments(error, effect) {
	const message_descriptor = get_descriptor(error, 'message');

	// if the message was already changed and it's not configurable we can't change it
	// or it will throw a different error swallowing the original error
	if (message_descriptor && !message_descriptor.configurable) return;

	var indent = is_firefox ? '  ' : '\t';
	var component_stack = `\n${indent}in ${effect.fn?.name || '<unknown>'}`;
	var context = effect.ctx;

	while (context !== null) {
		component_stack += `\n${indent}in ${context.function?.[FILENAME].split('/').pop()}`;
		context = context.p;
	}

	return {
		message: error.message + `\n${component_stack}\n`,
		stack: error.stack
			?.split('\n')
			.filter((line) => !line.includes('svelte/src/internal'))
			.join('\n')
	};
}

/**
 * @param {Error} error
 */
function apply_adjustments(error) {
	const adjusted = adjustments.get(error);

	if (adjusted) {
		define_property(error, 'message', {
			value: adjusted.message
		});

		define_property(error, 'stack', {
			value: adjusted.stack
		});
	}
}

/** @import { ComponentContext, ComponentContextLegacy, Derived, Effect, TemplateNode, TransitionManager } from '#client' */
/** @import { Blocker } from './async.js' */

/**
 * @param {'$effect' | '$effect.pre' | '$inspect'} rune
 */
function validate_effect(rune) {
	if (active_effect === null) {
		if (active_reaction === null) {
			effect_orphan(rune);
		}

		effect_in_unowned_derived();
	}

	if (is_destroying_effect) {
		effect_in_teardown(rune);
	}
}

/**
 * @param {Effect} effect
 * @param {Effect} parent_effect
 */
function push_effect(effect, parent_effect) {
	var parent_last = parent_effect.last;
	if (parent_last === null) {
		parent_effect.last = parent_effect.first = effect;
	} else {
		parent_last.next = effect;
		effect.prev = parent_last;
		parent_effect.last = effect;
	}
}

/**
 * @param {number} type
 * @param {null | (() => void | (() => void))} fn
 * @returns {Effect}
 */
function create_effect(type, fn) {
	var parent = active_effect;

	if (DEV) {
		// Ensure the parent is never an inspect effect
		while (parent !== null && (parent.f & EAGER_EFFECT) !== 0) {
			parent = parent.parent;
		}
	}

	if (parent !== null && (parent.f & INERT) !== 0) {
		type |= INERT;
	}

	/** @type {Effect} */
	var effect = {
		ctx: component_context,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: type | DIRTY | CONNECTED,
		first: null,
		fn,
		last: null,
		next: null,
		parent,
		b: parent && parent.b,
		prev: null,
		teardown: null,
		wv: 0,
		ac: null,
		r: current_renderer
	};

	if (DEV) {
		effect.component_function = dev_current_component_function;
	}

	/** @type {Effect | null} */
	var e = effect;

	if ((type & EFFECT) !== 0) {
		if (collected_effects !== null) {
			// created during traversal — collect and run afterwards
			collected_effects.push(effect);
		} else {
			// schedule for later
			Batch.ensure().schedule(effect, DIRTY);
		}
	} else if (fn !== null) {
		try {
			update_effect(effect);
		} catch (e) {
			destroy_effect(effect);
			throw e;
		}

		// if an effect doesn't need to be kept in the tree (because it
		// won't re-run, has no DOM, and has no teardown etc)
		// then we skip it and go to its child (if any)
		if (
			e.edges === null &&
			e.teardown === null &&
			e.nodes === null &&
			e.first === e.last && // either `null`, or a singular child
			(e.f & EFFECT_PRESERVED) === 0
		) {
			e = e.first;
			if ((type & BLOCK_EFFECT) !== 0 && (type & EFFECT_TRANSPARENT) !== 0 && e !== null) {
				e.f |= EFFECT_TRANSPARENT;
			}
		}
	}

	if (e !== null) {
		e.parent = parent;

		if (parent !== null) {
			push_effect(e, parent);
		}

		// if we're in a derived, add the effect there too
		if (
			active_reaction !== null &&
			(active_reaction.f & DERIVED) !== 0 &&
			(type & ROOT_EFFECT) === 0
		) {
			var derived = /** @type {Derived} */ (active_reaction);
			(derived.effects ??= []).push(e);
		}
	}

	return effect;
}

/**
 * Internal representation of `$effect.tracking()`
 * @returns {boolean}
 */
function effect_tracking() {
	return active_reaction !== null && !untracking;
}

/**
 * @param {() => void} fn
 */
function teardown(fn) {
	const effect = create_effect(RENDER_EFFECT, null);
	set_signal_status(effect, CLEAN);
	effect.teardown = fn;
	return effect;
}

/**
 * Internal representation of `$effect(...)`
 * @param {() => void | (() => void)} fn
 */
function user_effect(fn) {
	validate_effect('$effect');

	if (DEV) {
		define_property(fn, 'name', {
			value: '$effect'
		});
	}

	// Non-nested `$effect(...)` in a component should be deferred
	// until the component is mounted
	var flags = /** @type {Effect} */ (active_effect).f;
	var defer =
		!active_reaction &&
		(flags & BRANCH_EFFECT) !== 0 &&
		component_context !== null &&
		!component_context.i;

	if (defer) {
		// Top-level `$effect(...)` in an unmounted component — defer until mount
		var context = /** @type {ComponentContext} */ (component_context);
		(context.e ??= []).push(fn);
	} else {
		// Everything else — create immediately
		return create_user_effect(fn);
	}
}

/**
 * @param {() => void | (() => void)} fn
 */
function create_user_effect(fn) {
	return create_effect(EFFECT | USER_EFFECT, fn);
}

/**
 * Internal representation of `$effect.pre(...)`
 * @param {() => void | (() => void)} fn
 * @returns {Effect}
 */
function user_pre_effect(fn) {
	validate_effect('$effect.pre');
	if (DEV) {
		define_property(fn, 'name', {
			value: '$effect.pre'
		});
	}
	return create_effect(RENDER_EFFECT | USER_EFFECT, fn);
}

/**
 * An effect root whose children can transition out
 * @param {() => void} fn
 * @returns {(options?: { outro?: boolean }) => Promise<void>}
 */
function component_root(fn) {
	Batch.ensure();
	const effect = create_effect(ROOT_EFFECT | EFFECT_PRESERVED, fn);

	return (options = {}) => {
		return new Promise((fulfil) => {
			if (options.outro) {
				pause_effect(effect, () => {
					destroy_effect(effect);
					fulfil(undefined);
				});
			} else {
				destroy_effect(effect);
				fulfil(undefined);
			}
		});
	};
}

/**
 * @param {() => void | (() => void)} fn
 * @returns {Effect}
 */
function effect(fn) {
	return create_effect(EFFECT, fn);
}

/**
 * Internal representation of `$: ..`
 * @param {() => any} deps
 * @param {() => void | (() => void)} fn
 */
function legacy_pre_effect(deps, fn) {
	var context = /** @type {ComponentContextLegacy} */ (component_context);

	/** @type {{ effect: null | Effect, ran: boolean, deps: () => any }} */
	var token = { effect: null, ran: false, deps };

	context.l.$.push(token);

	token.effect = render_effect(() => {
		deps();

		// If this legacy pre effect has already run before the end of the reset, then
		// bail out to emulate the same behavior.
		if (token.ran) return;

		token.ran = true;

		var effect = /** @type {Effect} */ (active_effect);

		// here, we lie: by setting `active_effect` to be the parent branch, any writes
		// that happen inside `fn` will _not_ cause an unnecessary reschedule, because
		// the affected effects will be children of `active_effect`. this is safe
		// because these effects are known to run in the correct order
		try {
			set_active_effect(effect.parent);
			untrack(fn);
		} finally {
			set_active_effect(effect);
		}
	});
}

function legacy_pre_effect_reset() {
	var context = /** @type {ComponentContextLegacy} */ (component_context);

	render_effect(() => {
		// Run dirty `$:` statements
		for (var token of context.l.$) {
			token.deps();

			var effect = token.effect;

			// If the effect is CLEAN, then make it MAYBE_DIRTY. This ensures we traverse through
			// the effects dependencies and correctly ensure each dependency is up-to-date.
			if ((effect.f & CLEAN) !== 0 && effect.edges !== null) {
				set_signal_status(effect, MAYBE_DIRTY);
			}

			if (is_dirty(effect)) {
				update_effect(effect);
			}

			token.ran = false;
		}
	});
}

/**
 * @param {() => void | (() => void)} fn
 * @returns {Effect}
 */
function render_effect(fn, flags = 0) {
	return create_effect(RENDER_EFFECT | flags, fn);
}

/**
 * @param {(...expressions: any) => void | (() => void)} fn
 * @param {Array<() => any>} sync
 * @param {Array<() => Promise<any>>} async
 * @param {Blocker[]} blockers
 */
function template_effect(fn, sync = [], async = [], blockers = []) {
	flatten(blockers, sync, async, (values) => {
		create_effect(RENDER_EFFECT, () => {
			fn(...values.map(get$1));
		});
	});
}

/**
 * @param {() => void | (() => void)} fn
 * @param {number} flags
 */
function block(fn, flags = 0) {
	var effect = create_effect(BLOCK_EFFECT | flags, fn);
	if (DEV) {
		effect.dev_stack = dev_stack;
	}
	return effect;
}

/**
 * @param {(() => void)} fn
 */
function branch(fn) {
	return create_effect(BRANCH_EFFECT | EFFECT_PRESERVED, fn);
}

/**
 * @param {Effect} effect
 */
function execute_effect_teardown(effect) {
	var teardown = effect.teardown;
	if (teardown !== null) {
		const previously_destroying_effect = is_destroying_effect;
		const previous_teardown_version = teardown_version;
		const previous_teardown_context = teardown_context;
		const previous_reaction = active_reaction;
		set_is_destroying_effect(true);
		set_active_reaction(null);
		try {
			teardown.call(null);
		} catch (error) {
			// Route teardown errors through the boundary system so that a live
			// ancestor <svelte:boundary> can handle them. Boundaries that are
			// themselves mid-teardown are skipped by invoke_error_boundary.
			invoke_error_boundary(error, effect.parent);
		} finally {
			set_is_destroying_effect(previously_destroying_effect, previous_teardown_version);
			set_teardown_context(previous_teardown_context);
			set_active_reaction(previous_reaction);
		}
	}
}

/**
 * @param {Effect} signal
 * @param {boolean} remove_dom
 * @returns {void}
 */
function destroy_effect_children(signal, remove_dom = false) {
	var effect = signal.first;
	signal.first = signal.last = null;

	while (effect !== null) {

		var next = effect.next;

		if ((effect.f & ROOT_EFFECT) !== 0) {
			// this is now an independent root
			effect.parent = null;
		} else {
			destroy_effect(effect, remove_dom);
		}

		effect = next;
	}
}

/**
 * @param {Effect} signal
 * @returns {void}
 */
function destroy_block_effect_children(signal) {
	var effect = signal.first;

	while (effect !== null) {
		var next = effect.next;
		if ((effect.f & BRANCH_EFFECT) === 0) {
			destroy_effect(effect);
		}
		effect = next;
	}
}

/**
 * @param {Effect} effect
 * @param {boolean} [remove_dom]
 * @returns {void}
 */
function destroy_effect(effect, remove_dom = true) {
	var removed = false;

	try {
		if (
			(remove_dom || (effect.f & HEAD_EFFECT) !== 0) &&
			effect.nodes !== null &&
			effect.nodes.end !== null
		) {
			remove_effect_dom(effect.nodes.start, /** @type {TemplateNode} */ (effect.nodes.end));
			removed = true;
		}

		effect.f |= DESTROYING;
		destroy_effect_children(effect, remove_dom && !removed);
		remove_reactions(effect);

		var transitions = effect.nodes && effect.nodes.t;

		if (transitions !== null) {
			for (const transition of transitions) {
				transition.stop();
			}
		}

		execute_effect_teardown(effect);
	} finally {
	}

	effect.f ^= DESTROYING;
	effect.f |= DESTROYED;

	var parent = effect.parent;

	// If the parent doesn't have any children, then skip this work altogether
	if (parent !== null && parent.first !== null) {
		unlink_effect(effect);
	}

	if (DEV) {
		effect.component_function = null;
	}

	// `first` and `child` are nulled out in destroy_effect_children
	// we don't null out `parent` so that error propagation can work correctly
	effect.next =
		effect.prev =
		effect.teardown =
		effect.ctx =
		effect.deps =
		effect.dv =
		effect.edges =
		effect.fn =
		effect.nodes =
		effect.ac =
		effect.b =
		effect.r =
			null;
}

/**
 *
 * @param {TemplateNode | null} node
 * @param {TemplateNode} end
 */
function remove_effect_dom(node, end) {
	while (node !== null) {
		/** @type {TemplateNode | null} */
		var next = node === end ? null : get_next_sibling(node);

		remove_node(/** @type {ChildNode} */ (node));
		node = next;
	}
}

/**
 * Detach an effect from the effect tree, freeing up memory and
 * reducing the amount of work that happens on subsequent traversals
 * @param {Effect} effect
 */
function unlink_effect(effect) {
	var parent = effect.parent;
	var prev = effect.prev;
	var next = effect.next;

	if (prev !== null) prev.next = next;
	if (next !== null) next.prev = prev;

	if (parent !== null) {
		if (parent.first === effect) parent.first = next;
		if (parent.last === effect) parent.last = prev;
	}
}

/**
 * When a block effect is removed, we don't immediately destroy it or yank it
 * out of the DOM, because it might have transitions. Instead, we 'pause' it.
 * It stays around (in memory, and in the DOM) until outro transitions have
 * completed, and if the state change is reversed then we _resume_ it.
 * A paused effect does not update, and the DOM subtree becomes inert.
 * @param {Effect} effect
 * @param {() => void} [callback]
 * @param {boolean} [destroy]
 */
function pause_effect(effect, callback, destroy = true) {
	/** @type {TransitionManager[]} */
	var transitions = [];

	effect.f |= PAUSED;
	pause_children(effect, transitions, true);

	var fn = () => {
		if (destroy) destroy_effect(effect);
		if (callback) callback();
	};

	var remaining = transitions.length;

	if (remaining > 0) {
		var context = teardown_context;

		var check = () => {
			if (!--remaining) {
				var previous_context = teardown_context;

				try {
					if (context) {
						// Other outros can share this context, and state may have changed
						// since its derived values were cached.
						context.derived_cache.clear();
						set_teardown_context(context);
					}
					fn();
				} finally {
					if (context) set_teardown_context(previous_context);
				}
			}
		};

		for (var transition of transitions) {
			transition.out(check);
		}
	} else {
		fn();
	}
}

/**
 * @param {Effect} effect
 * @param {TransitionManager[]} transitions
 * @param {boolean} local
 */
function pause_children(effect, transitions, local) {
	if ((effect.f & INERT) !== 0) return;
	effect.f ^= INERT;

	var t = effect.nodes && effect.nodes.t;

	if (t !== null) {
		for (const transition of t) {
			if (transition.is_global || local) {
				transitions.push(transition);
			}
		}
	}

	var child = effect.first;

	while (child !== null) {
		var sibling = child.next;

		// If this child is a root effect, then it will become an independent root when its parent
		// is destroyed, it should therefore not become inert nor partake in transitions.
		if ((child.f & ROOT_EFFECT) === 0) {
			var transparent =
				(child.f & EFFECT_TRANSPARENT) !== 0 ||
				// If this is a branch effect without a block effect parent,
				// it means the parent block effect was pruned. In that case,
				// transparency information was transferred to the branch effect.
				((child.f & BRANCH_EFFECT) !== 0 && (effect.f & BLOCK_EFFECT) !== 0);
			// TODO we don't need to call pause_children recursively with a linked list in place
			// it's slightly more involved though as we have to account for `transparent` changing
			// through the tree.
			pause_children(child, transitions, transparent ? local : false);
		}

		child = sibling;
	}
}

/**
 * The opposite of `pause_effect`. We call this if (for example)
 * `x` becomes falsy then truthy: `{#if x}...{/if}`
 * @param {Effect} effect
 */
function resume_effect(effect) {
	effect.f &= ~PAUSED;
	resume_children(effect, true);
}

/**
 * @param {Effect} effect
 * @param {boolean} local
 */
function resume_children(effect, local) {
	// this subtree was paused for its own reasons (e.g. a block whose condition
	// is still false) — its controller will resume or destroy it
	if ((effect.f & PAUSED) !== 0) return;

	if ((effect.f & INERT) === 0) return;
	effect.f ^= INERT;

	// If a dependency of this effect may have changed while it was paused,
	// schedule the effect to update. we don't use `is_dirty`
	// here because we don't want to eagerly recompute a derived like
	// `{#if foo}{foo.bar()}{/if}` if `foo` is now `undefined`.
	// Even clean pending boundaries need another readiness check after resuming.
	var needs_reveal = async_mode_flag  ;

	if ((effect.f & CLEAN) === 0 || needs_reveal) {
		// Assumption: This happens during the commit phase of the batch, causing another flush, but it's safe
		Batch.ensure().schedule(effect, MAYBE_DIRTY);
	}

	var child = effect.first;

	while (child !== null) {
		var sibling = child.next;
		var transparent = (child.f & EFFECT_TRANSPARENT) !== 0 || (child.f & BRANCH_EFFECT) !== 0;
		// TODO we don't need to call resume_children recursively with a linked list in place
		// it's slightly more involved though as we have to account for `transparent` changing
		// through the tree.
		resume_children(child, transparent ? local : false);
		child = sibling;
	}

	var t = effect.nodes && effect.nodes.t;

	if (t !== null) {
		for (const transition of t) {
			if (transition.is_global || local) {
				transition.in();
			}
		}
	}
}

/**
 * @param {Effect} effect
 * @param {DocumentFragment} fragment
 */
function move_effect(effect, fragment) {
	if (!effect.nodes) return;

	try {
		/** @type {TemplateNode | null} */
		var node = effect.nodes.start;
		var end = effect.nodes.end;

		while (node !== null) {
			/** @type {TemplateNode | null} */
			var next = node === end ? null : get_next_sibling(node);

			append_child(fragment, node);
			node = next;
		}
	} finally {
	}
}

let listening_to_form_reset = false;

function add_form_reset_listener() {
	if (!listening_to_form_reset) {
		listening_to_form_reset = true;
		add_event_listener(
			document,
			'reset',
			(evt) => {
				// Needs to happen one tick later or else the dom properties of the form
				// elements have not updated to their reset values yet
				Promise.resolve().then(() => {
					if (!evt.defaultPrevented) {
						for (const e of /**@type {HTMLFormElement} */ (evt.target).elements) {
							/** @type {any} */ (e)[FORM_RESET_HANDLER]?.();
						}
					}
				});
			},
			// In the capture phase to guarantee we get noticed of it (no possibility of stopPropagation)
			{ capture: true }
		);
	}
}

/**
 * @template T
 * @param {() => T} fn
 */
function without_reactive_context(fn) {
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		return fn();
	} finally {
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}

/**
 * Listen to the given event, and then instantiate a global form reset listener if not already done,
 * to notify all bindings when the form is reset
 * @param {HTMLElement} element
 * @param {string} event
 * @param {(is_reset?: true) => void} handler
 * @param {(is_reset?: true) => void} [on_reset]
 */
function listen_to_event_and_reset_event(element, event, handler, on_reset = handler) {
	element.addEventListener(event, () => without_reactive_context(handler));
	const prev = /** @type {any} */ (element)[FORM_RESET_HANDLER];
	if (prev) {
		// special case for checkbox that can have multiple binds (group & checked)
		/** @type {any} */ (element)[FORM_RESET_HANDLER] = () => {
			prev();
			on_reset(true);
		};
	} else {
		/** @type {any} */ (element)[FORM_RESET_HANDLER] = () => on_reset(true);
	}

	add_form_reset_listener();
}

/** @import { BatchRecord, BatchValue, Derived, DerivedRecord, Effect, Reaction, Source, Value } from '#client' */

let is_destroying_effect = false;

/** The write version when the running teardown started — later writes happened in it, and aren't reverted */
let teardown_version = 0;

/**
 * @param {boolean} value
 * @param {number} [version]
 */
function set_is_destroying_effect(value, version = write_version) {
	is_destroying_effect = value;
	teardown_version = version;
}

/**
 * The result of the latest run of a derived in a teardown, which only the teardown sees: `update_dependencies` sets
 * it — that's where the run's dependencies, which determine its version, are known — instead of storing the run, and
 * `teardown_view` takes it right after `execute_derived`
 * @type {BatchValue}
 */
let teardown_run = { v: undefined, wv: 0, e: false, assigned: false };

/** @type {null | Reaction} */
let active_reaction = null;

let untracking = false;

/** @param {null | Reaction} reaction */
function set_active_reaction(reaction) {
	active_reaction = reaction;
}

/** @type {null | Effect} */
let active_effect = null;

/** @param {null | Effect} effect */
function set_active_effect(effect) {
	active_effect = effect;
}

/**
 * When sources are created within a reaction, reading and writing
 * them within that reaction should not cause a re-run
 * @type {null | Set<Value>}
 */
let current_sources = null;

/** @param {Value} value */
function push_reaction_value(value) {
	if (
		active_reaction !== null &&
		(((active_reaction.f & REACTION_IS_UPDATING) !== 0) ||
			(active_reaction.f & DERIVED) !== 0)
	) {
		(current_sources ??= new Set()).add(value);
	}
}

/**
 * The dependencies of the reaction that is currently being executed. In many cases,
 * the dependencies are unchanged between runs, and so this will be `null` unless
 * and until a new dependency is accessed — we track this via `skipped_deps`
 * @type {null | Value[]}
 */
let new_deps = null;

let skipped_deps = 0;

/**
 * The versions of the disconnected deriveds that the current reaction's run read while a view of the world was
 * active, as `get_view` returned them. The view's cache doesn't hold disconnected deriveds, so it can't tell
 * afterwards which version the run saw (see `seen_version`), but the run itself knows. `-1` if it read different
 * versions of the same derived
 * @type {Map<Derived, number> | null}
 */
let view_read_versions = null;

/**
 * Tracks writes that the effect it's executed in doesn't listen to yet,
 * so that the dependency can be added to the effect later on if it then reads it
 * @type {null | Value[]}
 */
let untracked_writes = null;

/** @param {null | Value[]} value */
function set_untracked_writes(value) {
	untracked_writes = value;
}

/**
 * @type {number} Used by sources and deriveds for handling updates: every new value — whether it is
 * the real-world (i.e. latest) one, or only exists within a batch — gets a new version. Versions
 * identify values, they are only ever compared for equality (except for `$inspect.trace`).
 * Version starts from 1 so that unowned deriveds differentiate between a created effect and a run one for tracing
 **/
let write_version = 1;

/** @type {number} Used to version each read of a source of derived to avoid duplicating dependencies inside a reaction */
let read_version = 0;

let update_version = read_version;

/** @param {number} value */
function set_update_version(value) {
	update_version = value;
}

/** Number of dependency checks in an outermost derived read, or 0 outside one. */
let checked_deps = 0;

/**
 * Successfully checked disconnected deriveds, valid only within that read: `null` for a check in the real world,
 * else what `get_view` resolved in the active view (which doesn't change during a read) — which the view's cache
 * can't hold, since nothing would remove it when it becomes stale. With the version it had, since it can be the
 * derived itself (its global state applies), whose run a real-world evaluation can replace
 * @type {Map<Derived, { entry: Derived | DerivedRecord | BatchValue, wv: number } | null> | null}
 */
let derived_checks = null;

/** Explicit writes can invalidate checks even before the memo is allocated. */
let derived_checks_version = 0;

function invalidate_derived_checks() {
	if (checked_deps !== 0) {
		derived_checks?.clear();
		derived_checks_version++;
	}
}

/** End an outermost derived read (see `get`) */
function end_derived_checks() {
	checked_deps = 0;
	derived_checks = null;
}

/**
 * What `get_view` resolved for a disconnected derived earlier in the current outermost derived read, if anything
 * @param {Derived} derived
 * @returns {Derived | DerivedRecord | BatchValue | undefined}
 */
function get_view_check(derived) {
	if (derived_checks === null) return;

	var check = derived_checks.get(derived);
	if (check && check.entry.wv === check.wv) return check.entry;
}

/**
 * Remember what `get_view` resolved for a disconnected derived, unless an explicit write happened since it
 * started (`version` is the `derived_checks_version` from then), which may have invalidated what it read
 * @param {Derived} derived
 * @param {Derived | DerivedRecord | BatchValue} entry
 * @param {number} version
 */
function set_view_check(derived, entry, version) {
	if (derived_checks !== null && version === derived_checks_version) {
		derived_checks.set(derived, { entry, wv: entry.wv });
	}
}

/** @param {boolean} [is_derived] A computed result, rather than an explicit write (including a derived assignment). */
function increment_write_version(is_derived = false) {
	if (!is_derived) invalidate_derived_checks();
	return ++write_version;
}

/**
 * The version `signal` has in the active view of the world, bringing deriveds up to date
 * @param {Value} signal
 */
function version_of(signal) {
	if (batch_values === null) {
		update_derived(signal);
		return signal.wv;
	}

	if ((signal.f & DERIVED) !== 0) {
		return get_view(/** @type {Derived} */ (signal)).wv;
	}

	return (batch_values.get(signal) ?? signal).wv;
}

/**
 * Whether the values with the given versions are (still) what `deps` hold in the active view of the world.
 * Dependencies are checked in order and deriveds are brought up to date along the way, so that we
 * don't evaluate a derived that the reaction would no longer read (e.g. `a ? b : c` where `a` changed)
 * @param {Value[] | null} deps
 * @param {number[]} dv
 */
function is_current(deps, dv) {
	if (deps !== null) {
		// Within an outermost derived read in a batch's view, as in `is_dirty` for the real world: only pay
		// for a memo once repeated paths through the graph might be expensive (see `get_view_check`)
		if (checked_deps !== 0 && batch_values !== null) {
			checked_deps += dv.length;

			if (checked_deps > 100000) derived_checks ??= new Map();
		}

		for (var i = 0; i < dv.length; i++) {
			if (version_of(deps[i]) !== dv[i]) return false;
		}
	}

	return true;
}

/**
 * Whether none of `deps` has been written since the version `wv` in the active view of the world, which is
 * how a value assigned to a derived (whose version is `wv`) holds: until one of the values read by the run
 * that applies in the view (see `get_view`) is written after it. Comparing versions with those the
 * dependencies had at the time of the assignment, like `is_current` does, wouldn't work: a view might undo
 * a write the assignment saw, and a committed fork might apply one it didn't see — but both writes happened
 * before the assignment, so they don't make it outdated.
 *
 * This (and its counterpart in `teardown_view`) is where versions are compared by order across views. That only works for versions of writes
 * (including assignments), which are allocated when the write happens. A derived's version is allocated when it is
 * evaluated, which can be after the assignment even if everything it read was written before it (e.g. because it is
 * evaluated lazily, or again in another view). So a derived only counts as changed if, in addition, one of the
 * values its run in the view read was written after the assignment
 * @param {Value[] | null} deps
 * @param {number} wv
 * @param {Set<Derived | DerivedRecord | BatchValue> | null} [unchanged] runs that this walk found unchanged,
 * to avoid walking a derived that is reachable by more than one path (e.g. a diamond) once per path. Only valid
 * within one top-level call: `wv` and the view are fixed, and the walk itself doesn't write anything
 */
function changed_since(deps, wv, unchanged = null) {
	if (deps !== null) {
		for (var i = 0; i < deps.length; i++) {
			var dep = deps[i];

			if ((dep.f & DERIVED) === 0) {
				if (version_of(dep) > wv) return true;
				continue;
			}

			// the run of the derived that applies in the view, brought up to date — or a value assigned to it
			/** @type {Derived | DerivedRecord | BatchValue} */
			var run = /** @type {Derived} */ (dep);

			if (batch_values === null) {
				update_derived(/** @type {Derived} */ (dep));
			} else {
				run = get_view(/** @type {Derived} */ (dep));
			}

			// (an equal value keeps its version, so a derived whose value didn't change since doesn't count either)
			if (run.wv > wv) {
				var assigned = run === dep ? (dep.f & ASSIGNED) !== 0 : !('dv' in run);

				if (assigned) return true;

				// this run was already found to have no writes after `wv` below it
				if (unchanged === null) {
					unchanged = new Set();
				} else if (unchanged.has(run)) {
					continue;
				}

				if (changed_since(/** @type {DerivedRecord} */ (run).deps, wv, unchanged)) {
					return true;
				}

				unchanged.add(run);
			}
		}
	}

	return false;
}

/**
 * For block/async effects returns the record of the {@link view_batch} (if any), else reaction itself.
 * @param {Reaction} reaction
 * @returns {Reaction | BatchRecord}
 */
function run_of(reaction) {
	return (
		((reaction.f & (BLOCK_EFFECT | ASYNC)) !== 0 && view_batch?.get_record(reaction)) || reaction
	);
}

/**
 * Determines whether a derived or effect is dirty.
 * If it is MAYBE_DIRTY (or an assigned derived) and isn't, will set the status to CLEAN.
 * Deriveds are only checked like this in the real world — within the view of a batch,
 * see {@link get_view}. Effects are checked against the run that applies (see `run_of`).
 * @param {Reaction} reaction
 * @returns {boolean}
 */
function is_dirty(reaction) {
	var flags = reaction.f;

	if ((flags & (DIRTY | MAYBE_DIRTY)) === 0) {
		return false;
	}

	if ((flags & ASSIGNED) !== 0) {
		// A value assigned to a derived holds until one of its dependencies is written after it, which its flags
		// can't tell: writes that don't change the real world (e.g. those of a fork) mark the derived, too
		if (changed_since(reaction.deps, reaction.wv)) return true;
	} else if ((flags & DIRTY) !== 0) {
		return true;
	} else {
		var run = run_of(reaction);
		var deps = run.deps;
		var dv = run.dv;

		if (dv === null) return true;

		if (batch_values === null) {
			var checking = checked_deps !== 0;
			var checks_version = derived_checks_version;

			if (checking) {
				checked_deps += dv.length;
				// As in Batch#mark, only pay for a memo once repeated paths through the graph
				// might be expensive. Small derived reads don't allocate a memo.
				if (checked_deps > 100000) {
					derived_checks ??= new Map();
					if (
						(flags & CONNECTED) === 0 &&
						derived_checks.get(/** @type {Derived} */ (reaction)) === null
					) {
						return false;
					}
				}
			}

			for (var i = 0, length = dv.length; i < length; i++) {
				var dependency = /** @type {Value[]} */ (deps)[i];

				update_derived(dependency);

				if (dependency.wv !== dv[i]) return true;
			}

			// A write may have invalidated dependencies we already visited. Clearing the
			// memo alone wouldn't stop this in-flight check from adding a stale result.
			if (
				checking &&
				(flags & (CONNECTED | DERIVED)) === DERIVED &&
				checks_version === derived_checks_version
			) {
				// The memo may have been allocated while checking a dependency. Disconnected
				// deriveds must stay MAYBE_DIRTY, but need not be checked once per path.
				derived_checks?.set(/** @type {Derived} */ (reaction), null);
			}
		} else if (!is_current(deps, dv)) {
			return true;
		}
	}

	if ((flags & CONNECTED) !== 0) {
		set_signal_status(reaction, CLEAN);
	}

	return false;
}

/**
 * @param {Value} value
 * @param {Effect} effect
 * @param {Set<Reaction>} [seen]
 */
function schedule_possible_effect_self_invalidation(value, effect, seen) {
	var reactions = value.reactions;
	if (reactions === null) return;

	if (current_sources !== null && current_sources.has(value)) {
		return;
	}

	for (var i = 0; i < reactions.length; i++) {
		var reaction = reactions[i];

		if ((reaction.f & DERIVED) !== 0) {
			var derived = /** @type {Derived} */ (reaction);

			// Shared deriveds can be reached through many paths, but only need to be walked once.
			seen ??= new Set();
			if (seen.has(derived)) continue;
			seen.add(derived);

			schedule_possible_effect_self_invalidation(derived, effect, seen);
		} else if (effect === reaction) {
			var batch = /** @type {Batch} */ (current_batch);
			batch.schedule(effect, seen === undefined ? DIRTY : MAYBE_DIRTY);
		}
	}
}

/**
 * The controller of the signal of the run in progress, if it asked for one (see `get_abort_signal`). Once the run is
 * done, it's stored with the run: on the reaction for its global run, or on the record a batch holds of it
 * @type {AbortController | null}
 */
let abort_controller = null;

/**
 * Whether a run is invalid or a dependency's real-world version has changed.
 * This does not evaluate derived dependencies, which may themselves be outdated.
 * @param {Reaction | BatchRecord} run
 */
function is_outdated({ deps, dv }) {
	return dv === null || dv.some((version, i) => /** @type {Value[]} */ (deps)[i].wv !== version);
}

/**
 * Whether or not we should unconditionally record a reaction run within a batch, as opposed
 * to updating the signal directly. True for async effects, and previously-initialized
 * block effects (as long as they run during traversal, rather than on commit)
 * @param {number} flags
 */
function is_recorded_effect(flags) {
	if (
		(flags & ASYNC) === 0 &&
		(flags & (BLOCK_EFFECT | REACTION_RAN)) !== (BLOCK_EFFECT | REACTION_RAN)
	) {
		return false;
	}

	return view_batch !== null && view_batch === current_batch;
}

/** @param {Reaction} reaction */
function update_reaction(reaction) {
	var previous_deps = new_deps;
	var previous_skipped_deps = skipped_deps;
	var previous_view_read_versions = view_read_versions;
	var previous_untracked_writes = untracked_writes;
	var previous_reaction = active_reaction;
	var previous_sources = current_sources;
	var previous_component_context = component_context;
	var previous_untracking = untracking;
	var previous_update_version = update_version;

	var flags = reaction.f;

	new_deps = /** @type {null | Value[]} */ (null);
	skipped_deps = 0;
	view_read_versions = null;
	untracked_writes = null;
	active_reaction = (flags & (BRANCH_EFFECT | ROOT_EFFECT)) === 0 ? reaction : null;

	current_sources = null;
	set_component_context(reaction.ctx);
	untracking = false;
	update_version = ++read_version;

	var previous_abort_controller = abort_controller;
	abort_controller = null;

	try {
		reaction.f |= REACTION_IS_UPDATING;
		var fn = /** @type {Function} */ (reaction.fn);
		var result = fn();
		reaction.f |= REACTION_RAN;
		update_dependencies(reaction, flags, result, false);

		// If we're inside an effect and we have untracked writes, then we need to
		// ensure that if any of those untracked writes result in re-invalidation
		// of the current effect, then that happens accordingly
		if (
			is_runes() &&
			untracked_writes !== null &&
			!untracking &&
			// bail out if the effect didn't read anything
			(new_deps !== null || skipped_deps > 0) &&
			(reaction.f & (DERIVED | MAYBE_DIRTY | DIRTY)) === 0
		) {
			for (var i = 0; i < /** @type {Source[]} */ (untracked_writes).length; i++) {
				schedule_possible_effect_self_invalidation(
					untracked_writes[i],
					/** @type {Effect} */ (reaction)
				);
			}
		}

		// If we are returning to an previous reaction then
		// we need to increment the read version to ensure that
		// any dependencies in this reaction aren't marked with
		// the same version
		if (previous_reaction !== null && previous_reaction !== reaction) {
			read_version++;

			// update the `rv` of the previous reaction's deps — both existing and new —
			// so that they are not added again
			if (previous_reaction.deps !== null) {
				for (let i = 0; i < previous_skipped_deps; i += 1) {
					previous_reaction.deps[i].rv = read_version;
				}
			}

			if (previous_deps !== null) {
				for (const dep of previous_deps) {
					dep.rv = read_version;
				}
			}

			if (untracked_writes !== null) {
				if (previous_untracked_writes === null) {
					previous_untracked_writes = untracked_writes;
				} else {
					previous_untracked_writes.push(.../** @type {Source[]} */ (untracked_writes));
				}
			}
		}

		return result;
	} catch (error) {
		var value = error;

		try {
			value = handle_error(error);
		} finally {
			// Still commit the deps read before the throw, otherwise deriveds connected by this run keep no reader
			// and the reaction never re-runs when they change. For a derived, the error is the value of the run
			// (`get` throws it) — unless an error boundary took care of it
			update_dependencies(reaction, flags, value, value === error);
		}

		return value;
	} finally {
		/** @type {AbortController | null} */ (abort_controller)?.signal;

		reaction.f ^= REACTION_IS_UPDATING;
		new_deps = previous_deps;
		skipped_deps = previous_skipped_deps;
		view_read_versions = previous_view_read_versions;
		untracked_writes = previous_untracked_writes;
		active_reaction = previous_reaction;
		current_sources = previous_sources;
		set_component_context(previous_component_context);
		untracking = previous_untracking;
		update_version = previous_update_version;
		abort_controller = previous_abort_controller;
	}
}

/**
 * Store the result of the current run of `reaction` where it belongs — the versions of the
 * values it read and, for a derived, its value — and update the edges of the graph.
 *
 * A run belongs to the real world — and becomes the reaction's global state — unless
 * - it is a derived that read values which aren't the latest ones (it is then stored in the batch
 *   whose view of the world it ran in, see {@link get_view})
 * - it is an effect run that belongs to a batch (see {@link update_record})
 * - it is a derived evaluated in a teardown, in which case only the teardown sees it (see `teardown_view`)
 *
 * The edges of the graph (`reaction.edges` and the `reactions` of its dependencies) are a
 * superset of the dependencies of every live record, so that changes to any of them reach
 * the reaction. Global runs prune edges that neither the new run nor any batch record needs.
 * @param {Reaction} reaction
 * @param {number} flags the flags of the reaction before the run
 * @param {any} value the value of the run (only relevant for deriveds)
 * @param {boolean} error whether the value is an error
 */
function update_dependencies(reaction, flags, value, error) {
	var deps = reaction.deps;
	var length = skipped_deps + (new_deps === null ? 0 : new_deps.length);
	var dv = reaction.dv;

	// an effect can be destroyed while it runs, e.g. by an error boundary
	if ((reaction.f & DESTROYED) !== 0) {
		return;
	}

	if ((flags & DERIVED) !== 0 && is_destroying_effect) {
		// The run belongs to the teardown's view of the world (see `teardown_view`).
		// Its value can't be more recent than what it read
		var wv = 0;

		for (var j = 0; j < length; j++) {
			var dep =
				j < skipped_deps
					? /** @type {Value[]} */ (deps)[j]
					: /** @type {Value[]} */ (new_deps)[j - skipped_deps];

			wv = Math.max(wv, teardown_version_of(dep));
		}

		// TODO: the run's signal (if any) is never aborted — should we abort when the teardown's view of the
		// world is done with the run?
		teardown_run = {
			v: value,
			wv,
			e: error,
			assigned: (flags & ASSIGNED) !== 0
		};
		return;
	}

	// A run of a derived in the real world is its new global state. Other batches may still see the current one
	// (in a view, whether a derived's run is a global one is decided by `update_record`)
	if (
		(flags & DERIVED) !== 0 &&
		batch_values === null &&
		first_batch !== null &&
		first_batch.next !== null
	) {
		keep_global_run(/** @type {Derived} */ (reaction), flags);
	}

	// Fast path: the reaction read the same values as before, in the real world, and has no other edges
	if (
		new_deps === null &&
		batch_values === null &&
		dv !== null &&
		length === deps?.length &&
		reaction.edges === deps &&
		(flags & (BLOCK_EFFECT | ASYNC)) === 0
	) {
		// The run saw what its dependencies hold now — a write during the run after it read
		// the value marks it dirty (see `Batch#schedule`), so it doesn't take effect here
		for (var i = 0; i < length; i++) dv[i] = deps[i].wv;
		if (dv.length !== length) dv.length = length;

		if ((flags & DERIVED) !== 0) set_derived_value(/** @type {Derived} */ (reaction), value, error);

		return;
	}

	update_record(reaction, flags, length, value, error);
}

/**
 * Make `value` the (real-world) value of `derived` — it keeps its version if it is the same value
 * @param {Derived} derived
 * @param {any} value
 * @param {boolean} error
 */
function set_derived_value(derived, value, error) {
	// a run replaces a value that was assigned to the derived
	var flags = derived.f & ~ASSIGNED;

	if (error || (flags & ERROR_VALUE) !== 0 || !derived.equals(value)) {
		derived.v = value;
		derived.wv = increment_write_version(true);
		flags = error ? flags | ERROR_VALUE : flags & ~ERROR_VALUE;
	}

	derived.f = flags;
	update_derived_status(derived);
}

/**
 * The general case of `update_dependencies`, which
 * 1. decides where the run belongs: to the batch whose view of the world is active (as a record, see
 *    `Batch#records`), or to the real world (as the reaction's global state)
 * 2. records the versions of the values the run read (`dv`)
 * 3. updates the edges of the graph
 * 4. stores the run where it belongs
 * @param {Reaction} reaction
 * @param {number} flags the flags of the reaction before the run
 * @param {number} length the number of values the run read
 * @param {any} value the value of the run (only relevant for deriveds)
 * @param {boolean} error whether the value is an error
 */
function update_record(reaction, flags, length, value, error) {
	// Block and async effects that run while a batch is processed produce a result for that batch (the
	// branch it selected, the value an async expression resolved to for it), which it keeps until it
	// commits. The first run of a block effect is the exception — it creates (and commits) its initial
	// branch. (Whether a derived's run belongs to a batch depends on what it read, see below)
	var should_record = is_recorded_effect(flags);

	// A derived that has another version in the view than in the real world — because the view undoes an
	// assignment to it, or it was assigned in a fork — never runs for the real world (see `get_view`)
	if (batch_values !== null && (flags & DERIVED) !== 0) {
		var written = batch_values.get(/** @type {Derived} */ (reaction));

		if (written !== undefined && written.wv !== /** @type {Derived} */ (reaction).wv) {
			should_record = true;
		}
	}

	var deps = reaction.deps;
	var read = deps;
	if (new_deps !== null || skipped_deps !== deps?.length) {
		read =
			skipped_deps === 0
				? new_deps
				: /** @type {Value[]} */ (deps).slice(0, skipped_deps).concat(new_deps ?? []);
	}

	// A global run in the real world updates the versions in place. Anything else needs a new array:
	// a record must not share it with the global state, and a derived's run can turn out to belong
	// to the batch halfway through the loop
	var dv = !should_record && batch_values === null && reaction.dv !== null ? reaction.dv : [];

	for (var i = 0; i < length; i++) {
		var dep = /** @type {Value[]} */ (read)[i];
		dv[i] = seen_version(dep);

		// Within a batch's view, a derived's run belongs to the batch unless everything it read is the latest
		// value: the version it saw is the real-world one, and — for a derived — that one is up to date
		if (
			batch_values !== null &&
			(flags & DERIVED) !== 0 &&
			(dv[i] !== dep.wv || (dep.f & (DERIVED | CLEAN)) === DERIVED)
		) {
			should_record = true;
		}
	}

	if (dv.length !== length) dv.length = length;

	if (!should_record && batch_values !== null && (flags & DERIVED) !== 0) {
		keep_global_run(/** @type {Derived} */ (reaction), flags);
	}

	// The edges — `reaction.edges`, and `reaction` in the `reactions` of each of them — must cover what every
	// live run of the reaction read (its global run, and the records batches hold of it), so that a change to
	// any of those values reaches it. A batch-local run only adds edges; a global run replaces the previous
	// global dependencies, retaining those that batches still need. Their order is independent of the run's reads
	var keep = should_record || has_batch_record(reaction);
	var tracking = effect_tracking() && (reaction.f & CONNECTED) !== 0;
	var edges = reaction.edges;

	if (should_record && edges !== null) {
		if (new_deps !== null) {
			// the edges may be a run's `deps` as well, see `update_dependencies`
			reaction.edges = edges = edges.slice();
			for (dep of new_deps) {
				if (!includes.call(edges, dep)) {
					edges.push(dep);
					if (tracking) (dep.reactions ??= []).push(reaction);
				}
			}
		}
	} else if (!keep && edges === deps) {
		// The edges are exactly what the previous global run read (if anything), so — as on `main` —
		// the values this run read again, in the same order, stay connected, and the rest is replaced
		if (edges !== null) {
			for (i = skipped_deps; i < edges.length; i++) remove_reaction(reaction, edges[i]);
		}

		if (tracking && new_deps !== null) {
			for (dep of new_deps) (dep.reactions ??= []).push(reaction);
		}

		reaction.edges = read;
	} else {
		// The edges can include some that were retained for runs no batch holds anymore:
		// only those that this run or a record that a batch holds read remain
		var added = new Set(read);
		if (keep) {
			for (var b = first_batch; b !== null; b = b.next) {
				for (dep of b.records?.get(reaction)?.deps ?? []) added.add(dep);
			}
		}

		var next = keep ? Array.from(added) : read;

		for (dep of edges ?? []) {
			if (!added.delete(dep)) remove_reaction(reaction, dep);
		}

		if (tracking) {
			for (dep of added) (dep.reactions ??= []).push(reaction);
		}

		reaction.edges = next;
	}

	if (should_record) {
		var batch = /** @type {Batch} */ (view_batch);

		(batch.records ??= new Map()).set(
			reaction,
			(flags & DERIVED) !== 0
				? {
						deps: read,
						dv,
						v: value,
						e: error,
						wv: derived_version(/** @type {Derived} */ (reaction), batch, value, error),
						ac: abort_controller
					}
				: { deps: read, dv, ac: abort_controller }
		);
	} else {
		reaction.deps = read;
		reaction.dv = dv;

		if ((flags & DERIVED) !== 0) {
			set_derived_value(/** @type {Derived} */ (reaction), value, error);

			// A record of the derived in the active batch is outdated now. (Effects never have one at this point:
			// their runs only become global outside of processing, on their first run, or once the batch commits,
			// whose records are promoted by then)
			view_batch?.records?.delete(reaction);
		}
	}
}

/**
 * A run of `derived` that becomes its global state replaces the current one, which other batches may still see:
 * their views differ from the real world, and can undo the writes that made it outdated. It is kept as a record in
 * each of them that doesn't have one, so that they don't evaluate the derived again — which would give an equal value
 * a new version, and re-run what saw the current one (restarting async work, for example). That's also the case if
 * the new value is equal, and so keeps its version: the derived itself would still run again, with whatever side
 * effects it has (like asking for a new abort signal). (Like any record, it is only used where it `is_current`)
 *
 * If the derived uses an abort signal, the kept run's may have been aborted when the derived ran again. Only the batches
 * that the new run supersedes (see `supersedes`) keep it regardless — it stays aborted for them until something it read
 * changes in their view. The others (forks, later batches) evaluate the derived again.
 *
 * A fork's run supersedes nothing, though, so the run it replaces isn't aborted: a batch may still be waiting for it.
 * Every other batch keeps it then, and the record takes over its signal, which aborts once no batch holds the record
 * anymore (see `abort_record`)
 * @param {Derived} derived
 * @param {number} flags the flags of the derived before the run
 */
function keep_global_run(derived, flags) {
	var dv = derived.dv;

	if (
		// no valid run, or one that doesn't depend on anything — which is only run again if it was invalidated
		dv === null ||
		dv.length === 0 ||
		// an assigned value isn't a run, see `get_view`
		(flags & ASSIGNED) !== 0
	) {
		return;
	}

	/** @type {DerivedRecord | undefined} */
	var record;

	for (var batch = first_batch; batch !== null; batch = batch.next) {
		if (batch !== view_batch && !batch.records?.has(derived)) {
			// otherwise, the run's signal was aborted when the derived ran again, or is about to be (see `set_global_signal`).
			// (A separate `if`, so that bundlers can remove it when `ac` is always `null`, see `abort_signals_used`)
			{
				// All batches that retain this run share one record. (Its versions are copied: the
				// derived's next global run in the real world updates its own in place)
				record ??= {
					deps: derived.deps,
					dv: dv.slice(),
					v: derived.v,
					wv: derived.wv,
					e: (flags & ERROR_VALUE) !== 0
				};
				(batch.records ??= new Map()).set(derived, record);
			}
		}
	}
}

/**
 * The version of `signal` that the current run saw. Recording it never evaluates anything. A derived that
 * isn't in the view's cache anymore was invalidated by a write during the run — the run then doesn't count
 * as having seen its current version, just like in the real world, where a derived that changes during the
 * run gets a new version only once it is evaluated again. A derived that was disconnected when the run read
 * it can't be cached: the run remembers the version it read instead (see `view_read_versions`)
 * @param {Value} signal
 */
function seen_version(signal) {
	if (batch_values === null) return signal.wv;

	if ((signal.f & DERIVED) !== 0) {
		var cache = /** @type {Map<Derived, Derived | DerivedRecord | BatchValue>} */ (view_cache);
		var cached = cache.get(/** @type {Derived} */ (signal));
		if (cached !== undefined) return cached.wv;

		// the version the run read, if the derived was disconnected then: if a write invalidated it
		// since, it gets a new version when it's evaluated again, and the run is stale
		return view_read_versions?.get(/** @type {Derived} */ (signal)) ?? -1;
	}

	return (batch_values.get(signal) ?? signal).wv;
}

/**
 * Reuse the version of an equal value in the batch's previous run, then the global value,
 * or allocate a new one. Errors always get a new version
 * @param {Derived} derived
 * @param {Batch} batch
 * @param {any} value
 * @param {boolean} error
 */
function derived_version(derived, batch, value, error) {
	if (!error) {
		var previous = /** @type {DerivedRecord | undefined} */ (batch.get_record(derived));
		if (previous !== undefined && !previous.e && derived.equals.call(previous, value)) {
			return previous.wv;
		}

		if ((derived.f & ERROR_VALUE) === 0 && derived.equals(value)) return derived.wv;
	}

	return increment_write_version(true);
}

/**
 * Make the record a batch holds of `reaction` its global state, e.g. because the batch
 * committed, which makes its results the real-world ones (for a derived, that includes its value)
 * @param {Reaction} reaction
 * @param {BatchRecord} record
 */
function promote_record(reaction, record) {
	reaction.deps = record.deps;
	// The global run updates its versions in place. An effect's record is dropped when it is promoted, but
	// other batches can still hold a derived's (see `keep_global_run`), so that one keeps its own
	reaction.dv = (reaction.f & DERIVED) !== 0 ? record.dv.slice() : record.dv;

	if ((reaction.f & DERIVED) !== 0) {
		var derived = /** @type {Derived} */ (reaction);

		derived.v = record.v;
		derived.wv = /** @type {number} */ (record.wv);
		derived.f = (record.e ? derived.f | ERROR_VALUE : derived.f & ~ERROR_VALUE) & ~ASSIGNED;
		update_derived_status(derived);
	}
	reaction.ac = record.ac ?? null;
	record.ac = null;
}

/** @param {Reaction} reaction */
function has_batch_record(reaction) {
	for (var batch = first_batch; batch !== null; batch = batch.next) {
		if (batch.records?.has(reaction)) return true;
	}

	return false;
}

/**
 * Remove the edges of an effect that only runs no batch holds anymore needed (because the batch committed and
 * its record was promoted, or because it was dropped), once no batch holds a record of it, so that its edges are
 * what its global run read again. `update_record` only prunes edges in global runs,
 * which block and async effects hardly ever have: they run in batches.
 * (Not for deriveds: their edges also notify the reactions that read the value of a record that was dropped. They
 * are pruned by their next global run)
 * @param {Reaction} effect
 */
function prune_edges(effect) {
	var edges = effect.edges;
	var deps = effect.deps;

	if (edges === deps || has_batch_record(effect)) return;

	// (the edges are a superset of `deps`, so nothing needs to be connected)
	for (var dep of /** @type {Value[]} */ (edges)) {
		if (deps === null || !includes.call(deps, dep)) remove_reaction(effect, dep);
	}

	effect.edges = deps;
}

/**
 * Connect a reaction outside its normal dependency update, without duplicating subscriptions
 * @param {Value} signal
 * @param {Reaction} reaction
 */
function add_reaction(signal, reaction) {
	var reactions = (signal.reactions ??= []);
	if (!includes.call(reactions, reaction)) reactions.push(reaction);
}

/**
 * @template V
 * @param {Reaction} signal
 * @param {Value<V>} dependency
 * @returns {void}
 */
function remove_reaction(signal, dependency) {
	let reactions = dependency.reactions;
	if (reactions !== null) {
		var index = index_of.call(reactions, signal);
		if (index !== -1) {
			var new_length = reactions.length - 1;
			if (new_length === 0) {
				reactions = dependency.reactions = null;
			} else {
				// Swap with last element and then remove.
				reactions[index] = reactions[new_length];
				reactions.pop();
			}
		}
	}

	// If the derived has no reactions, then we can disconnect it from the graph,
	// allowing it to either reconnect in the future, or be GC'd by the VM.
	if (
		reactions === null &&
		(dependency.f & DERIVED) !== 0 &&
		// Destroying a child effect while updating a parent effect can cause a dependency to appear
		// to be unused, when in fact it is used by the currently-updating parent. Checking `new_deps`
		// allows us to skip the expensive work of disconnecting and immediately reconnecting it
		(new_deps === null || !includes.call(new_deps, dependency))
	) {
		var derived = /** @type {Derived} */ (dependency);

		if ((derived.f & CONNECTED) !== 0) {
			derived.f ^= CONNECTED;

			// `mark` no longer reaches the derived, so nothing would remove its view from the cache when it becomes stale
			view_cache?.delete(derived);
		}

		// In a fork it's possible that a derived is executed and gets reactions, then commits, but is
		// never re-executed. This is possible when the derived is only executed once in the context
		// of a new branch which happens before fork.commit() runs. In this case, the derived still has
		// UNINITIALIZED as its value, and then when it's losing its reactions we need to ensure it stays
		// DIRTY so it is reexecuted once someone wants its value again.
		if (derived.v !== UNINITIALIZED) {
			update_derived_status(derived);
		}

		// freeze any effects inside this derived
		freeze_derived_effects(derived);

		// Disconnect any reactions owned by this reaction
		remove_reactions(derived);
	}
}

/**
 * @param {Reaction} signal
 * @returns {void}
 */
function remove_reactions(signal) {
	var dependencies = signal.edges;
	if (dependencies === null) return;

	for (var i = 0; i < dependencies.length; i++) {
		remove_reaction(signal, dependencies[i]);
	}
}

/**
 * @param {Effect} effect
 * @returns {void}
 */
function update_effect(effect) {
	var flags = effect.f;

	if ((flags & DESTROYED) !== 0) {
		return;
	}

	set_signal_status(effect, CLEAN);

	var previous_effect = active_effect;

	active_effect = effect;

	if (DEV) {
		var previous_component_fn = dev_current_component_function;
		set_dev_current_component_function(effect.component_function);
		var previous_stack = /** @type {any} */ (dev_stack);
		// only block effects have a dev stack, keep the current one otherwise
		set_dev_stack(effect.dev_stack ?? dev_stack);
	}

	try {
		if ((flags & (BLOCK_EFFECT | MANAGED_EFFECT)) !== 0) {
			destroy_block_effect_children(effect);
		} else {
			destroy_effect_children(effect);
		}

		execute_effect_teardown(effect);
		var teardown = update_reaction(effect);
		effect.teardown = typeof teardown === 'function' ? teardown : null;

		// Whether an effect is dirty is determined by the exact versions of its dependencies (see
		// `update_dependencies`) — this only marks when it last ran, which `$inspect.trace` uses
		effect.wv = write_version;

		// In DEV, increment versions of any sources that were written to during the effect,
		// so that they are correctly marked as dirty when the effect re-runs
		if (DEV && tracing_mode_flag && (effect.f & DIRTY) !== 0 && effect.edges !== null) {
			for (var dep of effect.edges) {
				if (dep.set_during_effect) {
					dep.wv = increment_write_version();
					dep.set_during_effect = false;
				}
			}
		}
	} finally {
		active_effect = previous_effect;

		if (DEV) {
			set_dev_current_component_function(previous_component_fn);
			set_dev_stack(previous_stack);
		}
	}
}

/**
 * Returns a promise that resolves once any pending state changes have been applied.
 * @returns {Promise<void>}
 */
async function tick() {

	await Promise.resolve();

	// By calling flushSync we guarantee that any pending state changes are applied after one tick.
	// TODO look into whether we can make flushing subsequent updates synchronously in the future.
	flushSync();
}

/**
 * @template V
 * @param {Value<V>} signal
 * @returns {V}
 */
function get$1(signal) {
	var flags = signal.f;
	var is_derived = (flags & DERIVED) !== 0;
	var should_connect = false;

	/** The reaction that reads `signal` after an `await`, if any */
	var late_reader = null;

	// Register the dependency on the current reaction signal.
	if (active_reaction !== null && !untracking) {
		// if we're in a derived that is being read inside an _async_ derived,
		// it's possible that the effect was already destroyed. In this case,
		// we don't add the dependency, because that would create a memory leak
		var destroyed = active_effect !== null && (active_effect.f & DESTROYED) !== 0;

		if (!destroyed && (current_sources === null || !current_sources.has(signal))) {
			// Only connect deriveds when this read is recorded by a connected reaction.
			should_connect =
				is_derived && (signal.f & CONNECTED) === 0 && (active_reaction.f & CONNECTED) !== 0;

			var deps = active_reaction.deps;

			if ((active_reaction.f & REACTION_IS_UPDATING) !== 0) {
				// we're in the effect init/update cycle
				if (signal.rv < read_version) {
					signal.rv = read_version;

					// If the signal is accessing the same dependencies in the same
					// order as it did last time, increment `skipped_deps`
					// rather than updating `new_deps`, which creates GC cost
					if (new_deps === null && deps !== null && deps[skipped_deps] === signal) {
						skipped_deps++;
					} else if (new_deps === null) {
						new_deps = [signal];
					} else {
						new_deps.push(signal);
					}
				}
			} else {
				late_reader = active_reaction;

				// Late reads add an edge immediately, even if evaluating the value throws.
				var edges = active_reaction.edges;
				if (edges === null || !includes.call(edges, signal)) {
					active_reaction.edges = edges === null ? [signal] : [...edges, signal];
				}

				add_reaction(signal, active_reaction);
			}
		}
	}

	if (DEV) {
		if (
			!untracking &&
			// By checking that no batch is active we filter out false positives.
			// reactivity_loss_tracker is only reset after a microtask, so if a flush happens
			// before that, we get warnings for things we shouldn't warn on.
			view_batch === null &&
			reactivity_loss_tracker &&
			!reactivity_loss_tracker.warned &&
			(reactivity_loss_tracker.effect.f & REACTION_IS_UPDATING) === 0 &&
			!reactivity_loss_tracker.effect_deps.has(signal)
		) {
			reactivity_loss_tracker.warned = true;

			await_reactivity_loss(/** @type {string} */ (signal.label));

			var trace = get_error('traced at');
			// eslint-disable-next-line no-console
			if (trace) console.warn(trace);
		}

		recent_async_deriveds.delete(signal);
	}

	if (is_destroying_effect) {
		// teardowns have their own view of the world; nothing read here is recorded
		var held = teardown_view(signal);

		if (held !== undefined) {
			if (held.e) throw held.v;
			return held.v;
		}
	}

	/**
	 * The value (and version) as the active view of the world sees it, if it differs from the real
	 * world — for a derived, this is the derived itself if its global state applies (see `get_view`)
	 * @type {{ v: any, wv: number, e?: boolean } | undefined}
	 */
	var view;

	if (is_derived) {
		var derived = /** @type {Derived} */ (signal);

		var is_new = (derived.f & REACTION_RAN) === 0;

		if (should_connect) {
			// set the flag before the derived is (re)evaluated, so that
			// it is added as a reaction to its dependencies
			derived.f |= CONNECTED;
		}

		if ((flags & CONNECTED) === 0 && !is_new && checked_deps === 0) {
			// Untracked reads and reads that reconnect the graph check disconnected deriveds, which aren't marked
			// clean once checked: deduplicate them, so that they aren't checked once per path (see `derived_checks`).
			// A derived that was connected before the read only reads connected deriveds, so reads of connected
			// deriveds — the hot path — don't pay for this
			checked_deps = 1;

			try {
				if (batch_values === null) {
					update_derived(derived);
				} else {
					view = get_view(derived);
				}
			} finally {
				end_derived_checks();
			}
		} else if (batch_values === null) {
			update_derived(derived);
		} else {
			view = get_view(derived);
		}

		// the view doesn't cache a disconnected derived, so the run that reads it
		// remembers which version it saw (see `seen_version`)
		if (
			view !== undefined &&
			(derived.f & CONNECTED) === 0 &&
			active_reaction !== null &&
			!untracking &&
			(active_reaction.f & REACTION_IS_UPDATING) !== 0
		) {
			var seen = (view_read_versions ??= new Map()).get(derived);
			view_read_versions.set(derived, seen === undefined || seen === view.wv ? view.wv : -1);
		}

		if (should_connect && !is_new) {
			unfreeze_derived_effects(derived);
			reconnect(derived);
		}
	} else if (batch_values !== null) {
		view = batch_values.get(signal);
	}

	if (late_reader !== null) {
		record_late_read(late_reader, signal, view === undefined ? signal.wv : view.wv);
	}

	if (view !== undefined && view !== signal) {
		if (view.e) throw view.v;
		return view.v;
	}

	if ((signal.f & ERROR_VALUE) !== 0) {
		throw signal.v;
	}

	return signal.v;
}

/**
 * Record that `reaction` read `signal` (with the given version) after an `await`, i.e. after
 * its run — as part of the record of that run
 * @param {Reaction} reaction
 * @param {Value} signal
 * @param {number} version
 */
function record_late_read(reaction, signal, version) {
	var run = run_of(reaction);
	var deps = run.deps;

	if (run.dv !== null && (deps === null || !includes.call(deps, signal))) {
		run.deps = deps === null ? [signal] : [...deps, signal];
		run.dv.push(version);
	}
}

/**
 * (Re)connect a disconnected derived, so that it is notified
 * of changes in `mark_reactions`
 * @param {Derived} derived
 */
function reconnect(derived) {
	derived.f |= CONNECTED;

	if (derived.edges === null) return;

	for (const dep of derived.edges) {
		add_reaction(dep, derived);

		if ((dep.f & DERIVED) !== 0 && (dep.f & CONNECTED) === 0) {
			unfreeze_derived_effects(/** @type {Derived} */ (dep));
			reconnect(/** @type {Derived} */ (dep));
		}
	}
}

/**
 * The value of `signal` in the view of the world of the running teardown, if it differs from the active one:
 * teardowns revert the writes that caused them, apart from their own (see `TeardownContext`). Deriveds always
 * get one, since their runs in a teardown only belong to it, and it is cached until the view changes:
 * - a value written to the derived, while none of its dependencies is written after it (like in `get_view`)
 * - its global run, if its dependencies still have the versions that run read
 * - otherwise a new run (see `update_dependencies`), which keeps the version of the value it replaces if equal
 * @param {Value} signal
 * @returns {BatchValue | undefined}
 */
function teardown_view(signal) {
	var written =
		signal.wv > teardown_version ? undefined : teardown_context?.reverted_values.get(signal);

	if ((signal.f & DERIVED) === 0) return written;

	var derived = /** @type {Derived} */ (signal);
	var cache = (teardown_context ?? push_teardown_context()).derived_cache;
	var record = cache.get(derived);

	if (record !== undefined) return record;

	// A value written to the derived — reverted, or the active view's — holds if it was assigned, like in `get_view`:
	// the value from before an assignment may have been computed, with values that the teardown reverts
	var held = written ?? batch_values?.get(derived);
	var assigned = held === undefined ? (derived.f & ASSIGNED) !== 0 : held.assigned;
	// (the versions its global run read, if that can apply)
	var dv = held === undefined && !assigned ? derived.dv : null;
	var deps = derived.deps ?? [];
	var holds = assigned || dv !== null;
	var length = dv?.length ?? deps.length;

	held ??= {
		v: derived.v,
		wv: derived.wv,
		e: (derived.f & ERROR_VALUE) !== 0,
		assigned: (derived.f & ASSIGNED) !== 0
	};

	for (var i = 0; holds && i < length; i++) {
		var version = teardown_version_of(deps[i]);
		holds = dv === null ? version <= held.wv : version === dv[i];
	}

	if (holds) {
		record = held;
	} else {
		execute_derived(derived);
		record = teardown_run;

		if (held.wv < record.wv && !held.e && !record.e && derived.equals.call(held, record.v)) {
			record.wv = held.wv;
		}
	}

	cache.set(derived, record);
	return record;
}

/**
 * The version of `signal` in the view of the world of the running teardown
 * @param {Value} signal
 */
function teardown_version_of(signal) {
	return (teardown_view(signal) ?? batch_values?.get(signal) ?? signal).wv;
}

/**
 * When used inside a [`$derived`](https://svelte.dev/docs/svelte/$derived) or [`$effect`](https://svelte.dev/docs/svelte/$effect),
 * any state read inside `fn` will not be treated as a dependency.
 *
 * ```ts
 * $effect(() => {
 *   // this will run when `data` changes, but not when `time` changes
 *   save(data, {
 *     timestamp: untrack(() => time)
 *   });
 * });
 * ```
 * @template T
 * @param {() => T} fn
 * @returns {T}
 */
function untrack(fn) {
	var previous_untracking = untracking;
	try {
		untracking = true;
		return fn();
	} finally {
		untracking = previous_untracking;
	}
}

/**
 * Possibly traverse an object and read all its properties so that they're all reactive in case this is `$state`.
 * Does only check first level of an object for performance reasons (heuristic should be good for 99% of all cases).
 * @param {any} value
 * @returns {void}
 */
function deep_read_state(value) {
	if (typeof value !== 'object' || !value || value instanceof EventTarget) {
		return;
	}

	if (STATE_SYMBOL in value) {
		deep_read(value);
	} else if (!Array.isArray(value)) {
		for (let key in value) {
			const prop = value[key];
			if (typeof prop === 'object' && prop && STATE_SYMBOL in prop) {
				deep_read(prop);
			}
		}
	}
}

/**
 * Deeply traverse an object and read all its properties
 * so that they're all reactive in case this is `$state`
 * @param {any} value
 * @param {Set<any>} visited
 * @returns {void}
 */
function deep_read(value, visited = new Set()) {
	if (
		typeof value === 'object' &&
		value !== null &&
		// We don't want to traverse DOM elements
		!(value instanceof EventTarget) &&
		!visited.has(value)
	) {
		visited.add(value);
		// When working with a possible SvelteDate, this
		// will ensure we capture changes to it.
		if (value instanceof Date) {
			value.getTime();
		}
		for (let key in value) {
			try {
				deep_read(value[key], visited);
			} catch (e) {
				// continue
			}
		}
		const proto = get_prototype_of(value);
		if (
			proto !== Object.prototype &&
			proto !== Array.prototype &&
			proto !== Map.prototype &&
			proto !== Set.prototype &&
			proto !== Date.prototype
		) {
			const descriptors = get_descriptors(proto);
			for (let key in descriptors) {
				const get = descriptors[key].get;
				if (get) {
					try {
						get.call(value);
					} catch (e) {
						// continue
					}
				}
			}
		}
	}
}

/**
 * Subset of delegated events which should be passive by default.
 * These two are already passive via browser defaults on window, document and body.
 * But since
 * - we're delegating them
 * - they happen often
 * - they apply to mobile which is generally less performant
 * we're marking them as passive by default for other elements, too.
 */
const PASSIVE_EVENTS = ['touchstart', 'touchmove'];

/**
 * Returns `true` if `name` is a passive event
 * @param {string} name
 */
function is_passive_event(name) {
	return PASSIVE_EVENTS.includes(name);
}

/**
 * Prevent devtools trying to make `location` a clickable link by inserting a zero-width space
 * @template {string | undefined} T
 * @param {T} location
 * @returns {T};
 */
function sanitize_location(location) {
	return /** @type {T} */ (location?.replace(/\//g, '/\u200b'));
}

/** @import { DevStackEntry, SourceLocation } from '#client' */

/**
 * @param {Element} element
 * @param {{ file: string, line: number, column: number }} loc
 * @param {DevStackEntry | null} parent
 */
function set_dev_metadata(element, loc, parent = dev_stack) {
	// Keep structural comparisons of elements from traversing the component graph.
	define_property(element, '__svelte_meta', {
		value: { parent, loc, component: component_context },
		enumerable: false,
		writable: true,
		configurable: true
	});
}

/**
 * Assign locations immediately after cloning, before blocks or child components insert elements.
 * During hydration, the compiler calls the factory's `hydrate_assign_locations` method after the
 * template's children have their own locations and can be skipped.
 * @param {() => DocumentFragment | Element} fn
 * @param {string} filename
 * @param {SourceLocation[]} locations
 */
function add_locations(fn, filename, locations) {
	var create = () => {
		var dom = fn();

		{
			assign_locations$1(
				node_type(dom) === DOCUMENT_FRAGMENT_NODE ? get_first_child(dom) : dom,
				filename,
				locations
			);
		}

		return dom;
	};

	create.hydrate_assign_locations = (/** @type {Node} */ node) => {
	};

	return create;
}

/**
 * @param {Element} element
 * @param {string} filename
 * @param {SourceLocation} location
 */
function assign_location(element, filename, location) {
	set_dev_metadata(element, { file: filename, line: location[0], column: location[1] });

	if (location[2]) {
		assign_locations$1(get_first_child(element), filename, location[2]);
	}
}

/**
 * @param {Node | null} node
 * @param {string} filename
 * @param {SourceLocation[]} locations
 */
function assign_locations$1(node, filename, locations) {
	var i = 0;

	while (node && i < locations.length) {

		// @ts-expect-error
		if (node_type(node) === ELEMENT_NODE && !node.__svelte_meta) {
			assign_location(/** @type {Element} */ (node), filename, locations[i++]);
		}

		node = get_next_sibling(node);
	}
}

/**
 * Used on elements, as a map of event type -> event handler,
 * and on events themselves to track which element handled an event
 */
const event_symbol = Symbol('events');

// The native listener boundary at which a delegated descendant stopped propagation.
const propagation_stopped_at = Symbol('propagation stopped at');

/** @type {Set<string>} */
const all_registered_events = new Set();

/** @type {Set<(events: Array<string>) => void>} */
const root_event_handles = new Set();

/**
 * @param {string} event_name
 * @param {EventTarget} dom
 * @param {EventListener} [handler]
 * @param {AddEventListenerOptions} [options]
 */
function create_event(event_name, dom, handler, options = {}) {

	/**
	 * @this {EventTarget}
	 * @param  {...any} args
	 */
	function target_handler(...args) {
		var event = /** @type {Event} */ (args[0]);
		if (!options.capture) {
			// Only call in the bubble phase, else delegated events would be called before the capturing events
			handle_event_propagation.call(dom, event);
		}
		// Native stopPropagation() does not stop other listeners on the same element.
		// Only skip this callback if a delegated descendant stopped before reaching it.
		// @ts-expect-error
		if (options.capture || event[propagation_stopped_at] !== dom) {
			return without_reactive_context(() => {
				return handler?.call(this, event);
			});
		}
	}

	add_event_listener(dom, event_name, target_handler, options);

	return target_handler;
}

/**
 * @param {string} event_name
 * @param {Element} dom
 * @param {EventListener} [handler]
 * @param {boolean} [capture]
 * @param {boolean} [passive]
 * @returns {void}
 */
function event(event_name, dom, handler, capture, passive) {
	var options = { capture, passive };
	var target_handler = create_event(event_name, dom, handler, options);

	if (
		// if there's a renderer we will never add to body, window or document.
		(dom === document.body ||
			// @ts-ignore
			dom === window ||
			// @ts-ignore
			dom === document ||
			// Firefox has quirky behavior, it can happen that we still get "canplay" events when the element is already removed
			dom instanceof HTMLMediaElement)
	) {
		teardown(() => {
			remove_event_listener(dom, event_name, target_handler, options);
		});
	}
}

/**
 * @param {string} event_name
 * @param {Element} element
 * @param {EventListener} [handler]
 * @returns {void}
 */
function delegated(event_name, element, handler) {
	// @ts-expect-error
	(element[event_symbol] ??= {})[event_name] = handler;
}

/**
 * @param {Array<string>} events
 * @returns {void}
 */
function delegate(events) {
	for (var i = 0; i < events.length; i++) {
		all_registered_events.add(events[i]);
	}

	for (var fn of root_event_handles) {
		fn(events);
	}
}

/**
 * How many delegation roots are listening to each event type on each node
 * @type {Map<EventTarget, Map<string, number>>}
 */
const delegated_listeners = new Map();

/**
 * Makes `target` a root for delegated events: listens on `target` and on `document`
 * for every delegated event type, including types registered later, and dispatches
 * them to the handlers set with `delegated(...)`. Used for `mount`/`hydrate` targets,
 * and for DOM containers that DOM content is rendered into from a custom renderer.
 *
 * This always uses DOM methods directly (rather than renderer-aware operations),
 * since it may be torn down while a custom renderer is active.
 * @param {EventTarget} target
 * @returns {() => void} stops listening
 */
function listen_to_delegated_events(target) {
	/** @type {Set<string>} */
	var registered_events = new Set();

	/** @param {Array<string>} events */
	var event_handle = (events) => {
		for (var i = 0; i < events.length; i++) {
			var event_name = events[i];

			if (registered_events.has(event_name)) continue;
			registered_events.add(event_name);

			var passive = is_passive_event(event_name);

			// Add the event listener to both the target and the document.
			// The target listener ensures we catch events from within in case
			// the outer content stops propagation of the event.
			//
			// The document listener ensures we catch events that originate from elements that were
			// manually moved outside of the target (e.g. via manual portals).
			for (const node of [target, document]) {
				var counts = delegated_listeners.get(node);

				if (counts === undefined) {
					counts = new Map();
					delegated_listeners.set(node, counts);
				}

				var count = counts.get(event_name);

				if (count === undefined) {
					node.addEventListener(event_name, handle_event_propagation, { passive });
					counts.set(event_name, 1);
				} else {
					counts.set(event_name, count + 1);
				}
			}
		}
	};

	event_handle(array_from(all_registered_events));
	root_event_handles.add(event_handle);

	return () => {
		for (var event_name of registered_events) {
			for (const node of [target, document]) {
				var counts = /** @type {Map<string, number>} */ (delegated_listeners.get(node));
				var count = /** @type {number} */ (counts.get(event_name));

				if (--count == 0) {
					node.removeEventListener(event_name, handle_event_propagation);
					counts.delete(event_name);

					if (counts.size === 0) {
						delegated_listeners.delete(node);
					}
				} else {
					counts.set(event_name, count);
				}
			}
		}

		root_event_handles.delete(event_handle);
	};
}

// used to store the reference to the currently propagated event
// to prevent garbage collection between microtasks in Firefox (<= 141)
// If the event object is GCed too early, the expando __root property
// set on the event object is lost, causing the event delegation
// to process the event twice
let last_propagated_event = null;

// whether a task is already queued to clear `last_propagated_event`
let last_propagated_event_clear_scheduled = false;

/**
 * @this {EventTarget}
 * @param {Event} event
 * @returns {void}
 */
function handle_event_propagation(event) {
	// this function is custom renderers safe since it's invoked in `mount`
	var handler_element = this;
	var was_stopped = event.cancelBubble;

	// Another listener at this boundary may already have dispatched the delegated
	// handler that stopped propagation. Do not dispatch it again.
	// @ts-expect-error
	if (was_stopped && event[propagation_stopped_at] === handler_element) return;

	if (!was_stopped) {
		// The same event object may be dispatched again.
		// @ts-expect-error
		delete event[propagation_stopped_at];
	}

	var owner_document = /** @type {Node} */ (handler_element).ownerDocument;
	var event_name = event.type;
	var path = event.composedPath?.() || [];
	var current_target = /** @type {null | Element} */ (path[0] || event.target);

	last_propagated_event = event;

	// The reference is only needed while the event can still reach another
	// delegated root, i.e. during the current (synchronous) dispatch and its
	// microtask checkpoints. Clearing it in a later task preserves the
	// Firefox workaround while making sure the slot doesn't retain the last
	// event forever — through `event.target` it would otherwise keep the
	// entire detached subtree of whatever the user last clicked in alive
	// until the next delegated event happens to arrive.
	if (!last_propagated_event_clear_scheduled) {
		last_propagated_event_clear_scheduled = true;
		setTimeout(() => {
			last_propagated_event_clear_scheduled = false;
			last_propagated_event = null;
		});
	}

	// composedPath contains list of nodes the event has propagated through.
	// We check `event_symbol` to skip all nodes below it in case this is a
	// parent of the `event_symbol` node, which indicates that there's nested
	// mounted apps. In this case we don't want to trigger events multiple times.
	var path_idx = 0;

	// the `last_propagated_event === event` check is redundant, but
	// without it the variable will be DCE'd and things will
	// fail mysteriously in Firefox
	// @ts-expect-error is added below
	var handled_at = last_propagated_event === event && event[event_symbol];

	if (handled_at) {
		var at_idx = path.indexOf(handled_at);
		if (
			at_idx !== -1 &&
			(handler_element === document || handler_element === /** @type {any} */ (window))
		) {
			// This is the fallback document listener or a window listener, but the event was already handled
			// -> ignore, but set handle_at to document/window so that we're resetting the event
			// chain in case someone manually dispatches the same event object again.
			// @ts-expect-error
			event[event_symbol] = handler_element;
			return;
		}

		// We're deliberately not skipping if the index is higher, because
		// someone could create an event programmatically and emit it multiple times,
		// in which case we want to handle the whole propagation chain properly each time.
		// (this will only be a false negative if the event is dispatched multiple times and
		// the fallback document listener isn't reached in between, but that's super rare)
		var handler_idx = path.indexOf(handler_element);
		if (handler_idx === -1) {
			// handle_idx can theoretically be -1 (happened in some JSDOM testing scenarios with an event listener on the window object)
			// so guard against that, too, and assume that everything was handled at this point.
			return;
		}

		if (at_idx <= handler_idx) {
			path_idx = at_idx;
		}
	}

	current_target = /** @type {Element} */ (path[path_idx] || event.target);
	// there can only be one delegated event per element, and we either already handled the current target,
	// or this is the very first target in the chain which has a non-delegated listener, in which case it's safe
	// to handle a possible delegated event on it later (through the root delegation listener for example).
	if (current_target === handler_element) return;

	// Proxy currentTarget to correct target
	define_property(event, 'currentTarget', {
		configurable: true,
		get() {
			return current_target || owner_document;
		}
	});

	// This started because of Chromium issue https://chromestatus.com/feature/5128696823545856,
	// where removal or moving of the DOM can cause sync `blur` events to fire, which can cause logic
	// to run inside the current `active_reaction`, which isn't what we want at all. However, on reflection,
	// it's probably best that all events handled by Svelte have this behaviour, as we don't really want
	// an event handler to run in the context of another reaction or effect.
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);

	try {
		/**
		 * @type {unknown}
		 */
		var throw_error;
		/**
		 * @type {unknown[]}
		 */
		var other_errors = [];

		while (current_target !== null) {
			if (current_target === handler_element) break;

			try {
				// @ts-expect-error
				var delegated = current_target[event_symbol]?.[event_name];

				if (
					delegated != null &&
					(!(/** @type {any} */ (current_target).disabled) ||
						// DOM could've been updated already by the time this is reached, so we check this as well
						// -> the target could not have been disabled because it emits the event in the first place
						event.target === current_target)
				) {
					delegated.call(current_target, event);
				}
			} catch (error) {
				if (throw_error) {
					other_errors.push(error);
				} else {
					throw_error = error;
				}
			}
			if (event.cancelBubble) {
				if (!was_stopped) {
					// @ts-expect-error
					event[propagation_stopped_at] = handler_element;
				}
				break;
			}

			path_idx++;
			current_target = path_idx < path.length ? /** @type {Element} */ (path[path_idx]) : null;
		}

		if (throw_error) {
			for (let error of other_errors) {
				// Throw the rest of the errors, one-by-one on a microtask
				queueMicrotask(() => {
					throw error;
				});
			}
			throw throw_error;
		}
	} finally {
		// v8 can keep this getter alive in the event's descriptor cache after `currentTarget`
		// is deleted, so drop the reference instead of retaining the last node of the path
		current_target = null;
		// @ts-expect-error is used above
		event[event_symbol] = handler_element;
		// @ts-ignore remove proxy on currentTarget
		delete event.currentTarget;
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}

/**
 * In dev, warn if an event handler is not a function, as it means the
 * user probably called the handler or forgot to add a `() =>`
 * @param {() => (event: Event, ...args: any) => void} thunk
 * @param {EventTarget} element
 * @param {[Event, ...any]} args
 * @param {any} component
 * @param {[number, number]} [loc]
 * @param {boolean} [remove_parens]
 */
function apply(
	thunk,
	element,
	args,
	component,
	loc,
	has_side_effects = false,
	remove_parens = false
) {
	let handler;
	let error;

	try {
		handler = thunk();
	} catch (e) {
		error = e;
	}

	if (typeof handler !== 'function' && (has_side_effects || handler != null || error)) {
		const filename = component?.[FILENAME];
		const location = loc ? ` at ${filename}:${loc[0]}:${loc[1]}` : ` in ${filename}`;
		const phase = args[0]?.eventPhase < Event.BUBBLING_PHASE ? 'capture' : '';
		const event_name = args[0]?.type + phase;
		const description = `\`${event_name}\` handler${location}`;
		const suggestion = remove_parens ? 'remove the trailing `()`' : 'add a leading `() =>`';

		event_handler_invalid(description, suggestion);

		if (error) {
			throw error;
		}
	}
	handler?.apply(element, args);
}

const policy =
	// We gotta write it like this because after downleveling the pure comment may end up in the wrong location
	globalThis?.window?.trustedTypes &&
	/* @__PURE__ */ globalThis.window.trustedTypes.createPolicy('svelte-trusted-html', {
		/** @param {string} html */
		createHTML: (html) => {
			return html;
		}
	});

/** @param {string} html */
function create_trusted_html(html) {
	return /** @type {string} */ (policy?.createHTML(html) ?? html);
}

/**
 * @param {string} html
 */
function create_fragment_from_html(html) {
	var elem = create_element('template');
	set_inner_html(elem, create_trusted_html(html.replaceAll('<!>', '<!---->'))); // XHTML compliance
	return elem.content;
}

/** @import { Effect, EffectNodes, TemplateNode } from '#client' */
/** @import { TemplateStructure } from './types' */

/**
 * @param {TemplateNode} start
 * @param {TemplateNode | null} end
 */
function assign_nodes(start, end) {
	var effect = /** @type {Effect} */ (active_effect);
	if (effect.nodes === null) {
		effect.nodes = { start, end, a: null, t: null };
	}
}

/**
 * @param {string} content
 * @param {number} flags
 * @returns {() => Node | Node[]}
 */
/*#__NO_SIDE_EFFECTS__*/
function from_html(content, flags) {
	var is_fragment = (flags & TEMPLATE_FRAGMENT) !== 0;
	/** @type {Node} */
	var node;

	/**
	 * Whether or not the first item is a text/element node. If not, we need to
	 * create an additional comment node to act as `effect.nodes.start`
	 */
	var has_start = !content.startsWith('<!>');

	return () => {

		if (node === undefined) {
			node = create_fragment_from_html(has_start ? content : '<!>' + content);
			if (!is_fragment) node = /** @type {TemplateNode} */ (get_first_child(node));
		}

		// Keep clones in the page document to avoid repeated cross-document adoption
		// when templates are assembled with page-document fragments.
		var clone = /** @type {TemplateNode} */ (import_node(node, true));

		if (is_fragment) {
			var start = /** @type {TemplateNode} */ (get_first_child(clone));
			var end = /** @type {TemplateNode} */ (get_last_child(clone));

			assign_nodes(start, end);
		} else {
			assign_nodes(clone, clone);
		}

		return clone;
	};
}

/**
 * Don't mark this as side-effect-free, hydration needs to walk all nodes
 * @param {any} value
 */
function text(value = '') {
	{
		var t = create_text(value + '');
		assign_nodes(t, t);
		return t;
	}
}

/**
 * @returns {TemplateNode | DocumentFragment}
 */
function comment() {

	var frag = create_fragment();
	var start = create_comment('');
	var anchor = create_anchor();
	append_child(frag, start);
	append_child(frag, anchor);

	assign_nodes(start, anchor);

	return frag;
}

/**
 * Assign the created (or in hydration mode, traversed) dom elements to the current block
 * and insert the elements into the dom (in client mode).
 * @param {Text | Comment | Element} anchor
 * @param {DocumentFragment | Element} dom
 */
function append(anchor, dom) {

	if (anchor === null) {
		// edge case — void `<svelte:element>` with content
		return;
	}

	insert_before(anchor, /** @type {Node} */ (dom));
}

/** @import { Effect, Source, TemplateNode, } from '#client' */

/**
 * @typedef {{
 * 	 onerror?: ((error: unknown, reset: () => void) => void) | null;
 *   failed?: ((anchor: Node, error: () => unknown, reset: () => () => void) => void) | null;
 *   pending?: ((anchor: Node) => void) | null;
 * }} BoundaryProps
 */

var flags = EFFECT_TRANSPARENT | EFFECT_PRESERVED;

class Boundary {
	/** @type {Boundary | null} */
	parent;

	is_pending = false;

	/**
	 * API-level transformError transform function. Transforms errors before they reach the `failed` snippet.
	 * Inherited from parent boundary, or defaults to identity.
	 * @type {(error: unknown) => unknown}
	 */
	transform_error;

	/** @type {TemplateNode} */
	#anchor;

	/** @type {TemplateNode | null} */
	#hydrate_open = null;

	/** @type {BoundaryProps} */
	#props;

	/** @type {((anchor: Node) => void)} */
	#children;

	/** @type {Effect} */
	#effect;

	/** @type {Effect | null} */
	#main_effect = null;

	/** @type {Effect | null} */
	#pending_effect = null;

	/** @type {Effect | null} */
	#failed_effect = null;

	/** @type {DocumentFragment | null} */
	#offscreen_fragment = null;

	/**
	 * The number of pending async deriveds/expressions. Public so that `pending()` can
	 * create the `effect_pending` source with the current count
	 */
	local_pending_count = 0;
	#pending_count_update_queued = false;

	/**
	 * User effects created inside this boundary. They will run when the boundary is revealed
	 * @type {Effect[]}
	 */
	#effects = [];

	/**
	 * A source containing the number of pending async deriveds/expressions.
	 * Only created if `$effect.pending()` is used inside the boundary,
	 * otherwise updating the source results in needless `Batch.ensure()`
	 * calls followed by no-op flushes. Created and cleared by `pending()` (outside the class, so
	 * that `createSubscriber` is tree-shaken when `$effect.pending()` is unused)
	 * @type {Source<number> | null}
	 */
	effect_pending = null;

	/**
	 * Subscribes the current reaction to `effect_pending`. Created by `pending()` on first use
	 * @type {(() => void) | null}
	 */
	effect_pending_subscriber = null;

	/**
	 * @param {TemplateNode} node
	 * @param {BoundaryProps} props
	 * @param {((anchor: Node) => void)} children
	 * @param {((error: unknown) => unknown) | undefined} [transform_error]
	 */
	constructor(node, props, children, transform_error) {
		this.#anchor = node;
		this.#props = props;

		this.#children = (anchor) => {
			var effect = /** @type {Effect} */ (active_effect);

			effect.b = this;
			effect.f |= BOUNDARY_EFFECT;

			children(anchor);
		};

		this.parent = /** @type {Effect} */ (active_effect).b;

		// Inherit transform_error from parent boundary, or use the provided one, or default to identity
		this.transform_error = transform_error ?? this.parent?.transform_error ?? ((e) => e);

		this.#effect = block(() => {
			{
				this.#render();
			}
		}, flags);
	}

	#hydrate_resolved_content() {

		try {
			this.#main_effect = branch(() => this.#children(this.#anchor));
		} catch (error) {
			this.error(error);
		}
	}

	/**
	 * @param {unknown} error The deserialized error from the server's hydration comment
	 */
	#hydrate_failed_content(error) {
		const failed = this.#props.failed;
		const { reset, invoke_onerror } = this.#create_reset(error);

		// `onerror` may mutate state, which is disallowed while hydrating
		queue_micro_task(invoke_onerror);

		if (!failed) return;

		this.#failed_effect = branch(() => {
			failed(
				this.#anchor,
				() => error,
				() => reset
			);
		});
	}

	/**
	 * Creates the `reset` function for a failed boundary, along with a function
	 * that invokes `onerror` with it (if provided)
	 * @param {unknown} error
	 * @returns {{ reset: () => void, invoke_onerror: () => void }}
	 */
	#create_reset(error) {
		var did_reset = false;
		var calling_on_error = false;

		const reset = () => {
			if (this.#is_destroyed()) return;

			if (did_reset) {
				svelte_boundary_reset_noop();
				return;
			}

			did_reset = true;

			if (calling_on_error) {
				svelte_boundary_reset_onerror();
			}

			if (this.#failed_effect !== null) {
				pause_effect(this.#failed_effect, () => {
					this.#failed_effect = null;
				});
			}

			this.#run(() => {
				this.#render();
			});
		};

		const invoke_onerror = () => {
			if (this.#is_destroyed()) return;

			try {
				calling_on_error = true;
				this.#props.onerror?.(error, reset);
				calling_on_error = false;
			} catch (err) {
				invoke_error_boundary(err, this.#effect && this.#effect.parent);
			}
		};

		return { reset, invoke_onerror };
	}

	#is_destroyed() {
		return (this.#effect.f & (DESTROYED | DESTROYING)) !== 0;
	}

	#hydrate_pending_content() {
		this.#props.pending;
		return;
	}

	#render() {
		try {
			this.local_pending_count = 0;

			this.#main_effect = branch(() => {
				this.#children(this.#anchor);
			});

			const pending = async_mode_flag ? this.#props.pending : undefined;

			// We use `Batch.ensure()` rather than `current_batch` because a Cartesian demon
			// might have called `flushSync()` while we created `#main_effect`, in which case
			// `current_batch` will either be `null` or (if an `$effect` was scheduled)
			// the next batch, in which the boundary will be revealed.
			var batch = Batch.ensure();

			var fragment; if (pending && !this.is_ready(batch)) ;
		} catch (error) {
			this.error(error);
		}
	}

	/**
	 * Defer an effect inside a pending boundary until the boundary resolves
	 * @param {Effect} effect
	 */
	defer_effect(effect) {
		this.#effects.push(effect);
	}

	/**
	 * @template T
	 * @param {() => T} fn
	 */
	#run(fn) {
		var previous_effect = active_effect;
		var previous_reaction = active_reaction;
		var previous_ctx = component_context;

		set_active_effect(this.#effect);
		set_active_reaction(this.#effect);
		set_component_context(this.#effect.ctx);

		try {
			Batch.ensure();
			return fn();
		} finally {
			set_active_effect(previous_effect);
			set_active_reaction(previous_reaction);
			set_component_context(previous_ctx);
		}
	}

	/**
	 * @param {Batch} batch
	 */
	is_ready(batch) {
		return batch.is_boundary_ready(/** @type {Effect} */ (this.#main_effect));
	}

	reveal() {
		this.is_pending = false;

		if (this.#pending_effect) {
			pause_effect(this.#pending_effect, () => {
				this.#pending_effect = null;
			});
		}

		if (this.#offscreen_fragment) {

			try {
				insert_before(this.#anchor, this.#offscreen_fragment);
				this.#offscreen_fragment = null;
			} finally {
			}
		}
	}

	/**
	 * @param {Effect[]} queue
	 */
	queue_effects(queue) {
		for (const effect of this.#effects) {
			set_signal_status(effect, DIRTY);
			queue.push(effect);
		}

		this.#effects.length = 0;
	}

	/**
	 * Update the source that powers `$effect.pending()` inside this boundary.
	 * Do not call from inside the class
	 * @param {1 | -1} d
	 */
	update_effect_pending(d) {
		return;
	}

	/** @param {unknown} error */
	error(error) {
		if (error === HYDRATION_ERROR) {
			throw error;
		}

		// If we have nothing to capture the error, or if we hit an error while
		// rendering the fallback, re-throw for another boundary to handle.
		// (Without `boundaries_used`, this is a root boundary, which has neither — see its docs)
		{
			throw error;
		}
	}

	/**
	 * @param {unknown} error
	 */
	#handle_error(error) {
		// Only reachable from `error()` after the check above, so unreachable without `boundaries_used`.
		// This guard exists so that bundlers can drop the body (rollup can't remove unused class members)
		return;
	}
}

/** @import { ComponentContext, Effect, EffectNodes, TemplateNode } from '#client' */
/** @import { Component, ComponentType, SvelteComponent, MountOptions } from '../../index.js' */
/** @import { Renderer } from './custom-renderer/types.js' */

/**
 * This is normally true — block effects should run their intro transitions —
 * but is false during hydration (unless `options.intro` is `true`) and
 * when creating the children of a `<svelte:element>` that just changed tag
 */
let should_intro = true;

/**
 * @param {Element} text
 * @param {string} value
 * @returns {void}
 */
function set_text(text, value) {
	// For objects, we apply string coercion (which might make things like $state array references in the template reactive) before diffing
	var str = value == null ? '' : typeof value === 'object' ? `${value}` : value;
	// prettier-ignore
	if (str !== (/** @type {any} */ (text)[TEXT_CACHE] ??= get_node_value(text))) {
		/** @type {any} */ (text)[TEXT_CACHE] = str;
		set_node_value(text, `${str}`);
	}
}

/**
 * Mounts a component to the given target and returns the exports and potentially the props (if compiled with `accessors: true`) of the component.
 * Transitions will play during the initial render unless the `intro` option is set to `false`.
 *
 * @template {Record<string, any>} Props
 * @template {Record<string, any>} Exports
 * @template [Renderer=undefined]
 * @param {ComponentType<SvelteComponent<Props>> | Component<Props, Exports, any>} component
 * @param {MountOptions<Props, Renderer>} options
 * @returns {Exports}
 */
function mount(component, options) {
	return _mount(component, options);
}

/**
 * @template {Record<string, any>} Exports
 * @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
 * @param {MountOptions<any, any> & { renderer?: Renderer }} options
 * @returns {Exports}
 */
function _mount(Component, options) {

	return _mount_inner(Component, options);
}

/**
 * @template {Record<string, any>} Exports
 * @param {ComponentType<SvelteComponent<any>> | Component<any>} Component
 * @param {MountOptions<any, any> & { renderer?: Renderer }} options
 * @returns {Exports}
 */
function _mount_inner(
	Component,
	{ target, anchor, props = {}, events, context, intro = true, transformError, renderer }
) {
	/** @type {Exports} */
	// @ts-expect-error will be defined because the render effect runs synchronously
	var component = undefined;

	var unmount = component_root(() => {
		var anchor_node =
			anchor ?? /** @type {Text} */ (append_child(/** @type {Node} */ (target), create_anchor()));

		// Deliberately not `boundary()`, which would set `boundaries_used`, see its docs in boundary.js
		new Boundary(
			/** @type {TemplateNode} */ (anchor_node),
			{
				pending: () => {}
			},
			(anchor_node) => {
				push$1({});
				var ctx = /** @type {ComponentContext} */ (component_context);
				if (context) ctx.c = context;

				if (events) {
					// We can't spread the object or else we'd lose the state proxy stuff, if it is one
					/** @type {any} */ (props).$$events = events;
				}

				should_intro = intro;
				// @ts-expect-error the public typings are not what the actual function looks like
				component = Component(anchor_node, props) || mark_as_component();
				should_intro = true;

				pop();
			},
			transformError
		);

		// Setup event delegation _after_ component is mounted - if an error would happen during mount, it would otherwise not be cleaned up.
		// When mounting with a custom renderer the target isn't a DOM node; any DOM content inside it is rendered
		// into DOM containers that become delegation roots themselves (see `cross`)
		var stop_listening = renderer
			? null
			: listen_to_delegated_events(/** @type {EventTarget} */ (target));

		return () => {
			stop_listening?.();

			if (anchor_node !== anchor) {
				var parent = get_parent_node(/** @type {Node} */ (anchor_node));
				if (parent) remove_child(parent, /** @type {ChildNode} */ (anchor_node));
			}
		};
	});

	mounted_components.set(component, unmount);
	return component;
}

/**
 * References of the components that were mounted or hydrated.
 * Uses a `WeakMap` to avoid memory leaks.
 */
let mounted_components = new WeakMap();

/** @typedef {{ file: string, line: number, column: number }} Location */


/**
 * Sets up a validator that
 * - traverses the path of a prop to find out if it is allowed to be mutated
 * - checks that the binding chain is not interrupted
 * @param {Record<string, any>} props
 */
function create_ownership_validator(props) {
	const component = component_context?.function;
	const parent = component_context?.p?.function;

	return {
		/**
		 * @param {string} prop
		 * @param {any[]} path
		 * @param {any} result
		 * @param {number} line
		 * @param {number} column
		 */
		mutation: (prop, path, result, line, column) => {
			const name = path[0];
			if (is_bound_or_unset(props, name) || !parent) {
				return result;
			}

			/** @type {any} */
			let value = props;

			for (let i = 0; i < path.length - 1; i++) {
				value = value[path[i]];
				if (!value?.[STATE_SYMBOL]) {
					return result;
				}
			}

			const location = sanitize_location(`${component[FILENAME]}:${line}:${column}`);

			ownership_invalid_mutation(name, location, prop, parent[FILENAME]);

			return result;
		},
		/**
		 * @param {any} key
		 * @param {any} child_component
		 * @param {() => any} value
		 */
		binding: (key, child_component, value) => {
			if (!is_bound_or_unset(props, key) && parent && value()?.[STATE_SYMBOL]) {
				ownership_invalid_binding(
					component[FILENAME],
					key,
					child_component[FILENAME],
					parent[FILENAME]
				);
			}
		}
	};
}

/**
 * @param {Record<string, any>} props
 * @param {string} prop_name
 */
function is_bound_or_unset(props, prop_name) {
	// Can be the case when someone does `mount(Component, props)` with `let props = $state({...})`
	// or `createClassComponent(Component, props)`
	const is_entry_props = STATE_SYMBOL in props || LEGACY_PROPS in props;
	return (
		!!get_descriptor(props, prop_name)?.set ||
		(is_entry_props && prop_name in props) ||
		!(prop_name in props)
	);
}

/** @param {Function & { [FILENAME]: string }} target */
function check_target(target) {
	if (target) {
		component_api_invalid_new(target[FILENAME] ?? 'a component', target.name);
	}
}

function legacy_api() {
	const component = component_context?.function;

	/** @param {string} method */
	function error(method) {
		component_api_changed(method, component[FILENAME]);
	}

	return {
		$destroy: () => error('$destroy()'),
		$on: () => error('$on(...)'),
		$set: () => error('$set(...)')
	};
}

/**
 * @param {Node} anchor
 * @param {...(()=>any)[]} args
 */
function validate_snippet_args(anchor, ...args) {
	if ((typeof anchor !== 'object' || !(anchor instanceof Node))) {
		invalid_snippet_arguments();
	}

	for (let arg of args) {
		if (typeof arg !== 'function') {
			invalid_snippet_arguments();
		}
	}
}

/** @import { Effect, TemplateNode } from '#client' */
/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Batch } from '../../reactivity/batch.js' */

/**
 * @typedef {{ effect: Effect, fragment: DocumentFragment }} Branch
 */

/**
 * @template Key
 */
class BranchManager {
	/** @type {TemplateNode} */
	anchor;

	/** @type {Map<Batch, Key>} */
	#batches = new Map();

	/**
	 * Map of keys to effects that are currently rendered in the DOM.
	 * These effects are visible and actively part of the document tree.
	 * Example:
	 * ```
	 * {#if condition}
	 * 	foo
	 * {:else}
	 * 	bar
	 * {/if}
	 * ```
	 * Can result in the entries `true->Effect` and `false->Effect`
	 * @type {Map<Key, Effect>}
	 */
	#onscreen = new Map();

	/**
	 * Similar to #onscreen with respect to the keys, but contains branches that are not yet
	 * in the DOM, because their insertion is deferred.
	 * @type {Map<Key, Branch>}
	 */
	#offscreen = new Map();

	/**
	 * Keys of effects that are currently outroing
	 * @type {Set<Key>}
	 */
	#outroing = new Set();

	/**
	 * Whether to pause (i.e. outro) on change, or destroy immediately.
	 * This is necessary for `<svelte:element>`
	 */
	#transition = true;

	/**
	 * The renderer that was active when this BranchManager was created.
	 * Needed so that #commit can push the correct renderer when doing DOM operations
	 * outside of an effect context (e.g. as a batch commit callback).
	 * @type {Renderer | null}
	 */
	#renderer = null;

	/**
	 * @param {TemplateNode} anchor
	 * @param {boolean} transition
	 */
	constructor(anchor, transition = true) {
		this.anchor = anchor;
		this.#transition = transition;
		this.#renderer = current_renderer;
	}

	/**
	 * @param {Batch} batch
	 */
	#commit = (batch) => {
		// if this batch was made obsolete, bail
		if (!this.#batches.has(batch)) return;

		try {
			var key = /** @type {Key} */ (this.#batches.get(batch));

			var onscreen = this.#onscreen.get(key);

			if (onscreen) {
				// effect is already in the DOM — abort any current outro
				resume_effect(onscreen);
				this.#outroing.delete(key);
			} else {
				// effect is currently offscreen. put it in the DOM
				var offscreen = this.#offscreen.get(key);

				if (offscreen) {
					// effect could have been outro'ed before through a prior batch — resume if necessary
					resume_effect(offscreen.effect);
					this.#onscreen.set(key, offscreen.effect);
					this.#offscreen.delete(key);

					if (DEV) {
						// Tell hmr.js about the anchor it should use for updates,
						// since the initial one will be removed
						/** @type {any} */ (get_last_child(offscreen.fragment))[HMR_ANCHOR] = this.anchor;
					}

					// remove the anchor...
					remove_node(/** @type {ChildNode} */ (get_last_child(offscreen.fragment)));

					// ...and append the fragment
					insert_before(this.anchor, offscreen.fragment);
					onscreen = offscreen.effect;
					onscreen.f &= ~EFFECT_OFFSCREEN;
				}
			}

			// other batches can still commit (in any order), so their selections remain
			this.#discard(batch);

			// outro/destroy all onscreen effects...
			for (const [k, effect] of this.#onscreen) {
				// ...except the one that was just committed
				//    or those that are already outroing (else the transition is aborted and the effect destroyed right away)
				if (k === key || this.#outroing.has(k)) continue;

				const on_destroy = () => {
					const keys = Array.from(this.#batches.values());

					if (keys.includes(k)) {
						// keep the effect offscreen, as another batch will need it
						var fragment = create_fragment();
						move_effect(effect, fragment);

						append_child(fragment, create_anchor()); // TODO can we avoid this?

						this.#offscreen.set(k, { effect, fragment });
					} else {
						destroy_effect(effect);
					}

					this.#outroing.delete(k);
					this.#onscreen.delete(k);
				};

				if (this.#transition || !onscreen) {
					this.#outroing.add(k);
					pause_effect(effect, on_destroy, false);
				} else {
					on_destroy();
				}
			}
		} finally {
		}
	};

	/**
	 * @param {Batch} batch
	 */
	#discard = (batch) => {
		for (const b of this.#batches.keys()) {
			// (batches that were merged into another one don't select anything anymore)
			if (b === batch || !b.linked) this.#batches.delete(b);
		}

		const keys = Array.from(this.#batches.values());

		for (const [k, branch] of this.#offscreen) {
			if (!keys.includes(k)) {
				destroy_effect(branch.effect);
				this.#offscreen.delete(k);
			}
		}
	};

	/**
	 *
	 * @param {any} key
	 * @param {null | ((target: TemplateNode) => void)} fn
	 */
	ensure(key, fn) {
		var batch = /** @type {Batch} */ (current_batch);
		var defer = should_defer_append();

		if (fn && !this.#onscreen.has(key) && !this.#offscreen.has(key)) {
			if (defer) {
				var fragment = create_fragment();
				var target = create_anchor();

				append_child(fragment, target);

				var effect = branch(() => fn(target));

				// until it is committed, the branch only exists for the batches that select it
				effect.f |= EFFECT_OFFSCREEN;
				batch.unskip_new_effect(effect);

				this.#offscreen.set(key, { effect, fragment });
			} else {
				this.#onscreen.set(
					key,
					branch(() => fn(this.anchor))
				);
			}
		}

		this.#batches.set(batch, key);

		if (defer) {
			for (const [k, effect] of this.#onscreen) {
				if (k === key) {
					batch.unskip_effect(effect);
				} else {
					batch.skip_effect(effect);
				}
			}

			for (const [k, branch] of this.#offscreen) {
				if (k === key) {
					batch.unskip_effect(branch.effect);
				} else {
					batch.skip_effect(branch.effect);
				}
			}

			batch.oncommit(this.#commit);
			batch.ondiscard(this.#discard);
		} else {

			this.#commit(batch);
		}
	}
}

/** @import { Effect, Source, TemplateNode } from '#client' */

const PENDING = 0;
const THEN = 1;
const CATCH = 2;

/** @typedef {typeof PENDING | typeof THEN | typeof CATCH} AwaitState */

/**
 * @template V
 * @param {TemplateNode} node
 * @param {(() => any)} get_input
 * @param {null | ((anchor: Node) => void)} pending_fn
 * @param {null | ((anchor: Node, value: Source<V>) => void)} then_fn
 * @param {null | ((anchor: Node, error: unknown) => void)} catch_fn
 * @returns {void}
 */
function await_block(node, get_input, pending_fn, then_fn, catch_fn) {

	var runes = is_runes();

	var v = /** @type {V} */ (UNINITIALIZED);
	var value = runes ? source(v) : mutable_source(v, false, false);
	var error = runes ? source(v) : mutable_source(v, false, false);

	// like the result of an async expression, the states of a run belong to the batch
	// that holds them: another batch's commit doesn't overwrite them (see `BatchValue#async`)
	value.f |= ASYNC;
	error.f |= ASYNC;

	if (DEV) {
		value.label = '{#await ...} value';
		error.label = '{#await ...} error';
	}

	var branches = new BranchManager(node);

	/** The latest run of the block in the real world */
	var current = {};

	/**
	 * The latest run of the block in each fork that ran it. Once the fork is committed, that's a run of the real
	 * world (and so are its later runs), until a later run in the real world supersedes it (`null`)
	 * @type {Map<Batch, {} | null>}
	 */
	var forks = new Map();

	/** @param {Batch} batch */
	var commit = (batch) => {
		var run = forks.get(batch);
		if (run) current = run;
		forks.delete(batch);
	};

	/** @param {Batch} batch */
	var discard = (batch) => {
		forks.delete(batch);
	};

	/**
	 * @param {{}} run
	 * @param {Batch} batch
	 */
	var is_latest = (run, batch) => {
		if (forks.has(batch)) return forks.get(batch) === run;
		if (run !== current) return false;

		// a fork that was committed since supersedes it
		for (const [b, r] of forks) {
			if (!b.is_fork && r !== null) return false;
		}

		return true;
	};

	/**
	 * The batch that the states of a run in `batch` go into, if they aren't their own batch: the fork, so that they
	 * don't show before it's committed — and once it is, the batch it became, so that they land along with the rest
	 * of its changes while those are pending (its later runs, too: they replace the states it holds)
	 * @param {Batch} batch
	 */
	var owner = (batch) => {
		var target = merge_target(batch);
		return forks.has(batch) && target.linked ? target : null;
	};

	block(() => {
		var effect = /** @type {Effect} */ (active_effect);
		var batch = /** @type {Batch} */ (current_batch);
		var input = get_input();
		var run = {};

		// (not the first run, which creates the block for every batch's view, see `should_defer_append`)
		var fork = batch.is_fork && should_defer_append();

		if (fork || forks.has(batch)) {
			forks.set(batch, run);
			batch.oncommit(commit);
			batch.ondiscard(discard);
		}

		if (!fork) {
			for (const b of forks.keys()) {
				if (!b.is_fork && b !== batch) forks.set(b, null);
			}

			current = run;
		}

		if (is_promise(input)) {
			var restore = capture();
			var resolved = false;
			var sync = true;

			/**
			 * @param {(set: (source: Source, value: any) => void) => void} fn
			 */
			const resolve = (fn) => {
				if ((effect.f & DESTROYED) !== 0 || !is_latest(run, batch)) return;

				if (sync && hydrating) {
					// Wait until hydration is complete before switching from the server's pending branch.
					queueMicrotask(() => resolve(fn));
					return;
				}

				resolved = true;

				var target = owner(batch);

				// A synchronous thenable settles inside the running block, not in a continuation.
				// Keep its context and batch intact for the rest of the branch being created.
				if (sync) {
					try {
						fn(
							target === null
								? internal_set
								: (source, v) => /** @type {Batch} */ (target).capture(source, v, source.equals(v))
						);
					} catch (error) {
						invoke_error_boundary(error, effect);
					}

					return;
				}

				if (target !== null) {
					var previous = current_batch;
					restore(target);

					try {
						fn((source, v) => /** @type {Batch} */ (target).capture(source, v, source.equals(v)));
					} catch (error) {
						invoke_error_boundary(error, effect);
					} finally {
						unset_context(false);
						target.flush();
						if (previous?.linked) previous.activate();
					}

					return;
				}

				// We don't want to restore the previous batch here; {#await} blocks don't follow the async logic
				// we have elsewhere, instead pending/resolve/fail states are each their own batch so to speak.
				restore(null);
				// ...but it might still be set here. That means a `save(...)` has restored it — but that batch will
				// likely already have been committed by the time it resolves, and this resolve should be processed
				// in a separate batch. We're not using batch.deactivate()/activate() above because get_input()
				// could write to sources, which would then incorrectly create a new batch or could mess with
				// async_derived expecting a current_batch to exist.
				if (current_batch === batch) {
					batch.deactivate();
				}
				// Make sure we have a batch, since the branch manager expects one to exist
				Batch.ensure();

				try {
					fn(internal_set);
				} catch (error) {
					invoke_error_boundary(error, effect);
				} finally {
					unset_context(false);

					// without this, the DOM does not update until two ticks after the promise
					// resolves, which is unexpected behaviour (and somewhat irksome to test)
					if (!is_flushing_sync) flushSync();
				}
			};

			input.then(
				(v) => {
					resolve((set) => {
						set(value, v);
						branches.ensure(THEN, then_fn && ((target) => then_fn(target, value)));
					});
				},
				(e) => {
					resolve((set) => {
						set(error, e);
						branches.ensure(CATCH, catch_fn && ((target) => catch_fn(target, error)));

						if (!catch_fn) {
							// Rethrow the error if no catch block exists
							throw e;
						}
					});
				}
			);

			sync = false;

			{
				// Wait a microtask before checking if we should show the pending state as
				// the promise might have resolved by then
				queue_micro_task(() => {
					if (!resolved) {
						resolve(() => {
							branches.ensure(PENDING, pending_fn);
						});
					}
				});
			}
		} else {
			if (owner(batch) === batch) batch.capture(value, input, value.equals(input));
			else internal_set(value, input);

			branches.ensure(THEN, then_fn && ((target) => then_fn(target, value)));
		}
	}, EFFECT_PRESERVED); // states are selected asynchronously: keep the effect even without dependencies
}

/** @import { TemplateNode } from '#client' */

/**
 * @param {TemplateNode} node
 * @param {(branch: (fn: (anchor: Node) => void, key?: number | false) => void) => void} fn
 * @param {boolean} [elseif] True if this is an `{:else if ...}` block rather than an `{#if ...}`, as that affects which transitions are considered 'local'
 * @returns {void}
 */
function if_block(node, fn, elseif = false) {

	var branches = new BranchManager(node);
	var flags = elseif ? EFFECT_TRANSPARENT : 0;

	/**
	 * @param {number | false} key
	 * @param {null | ((anchor: Node) => void)} fn
	 */
	function update_branch(key, fn) {

		branches.ensure(key, fn);
	}

	block(() => {
		var has_branch = false;

		fn((fn, key = 0) => {
			has_branch = true;
			update_branch(key, fn);
		});

		if (!has_branch) {
			update_branch(-1, null);
		}
	}, flags);
}

function r(e){var t,f,n="";if("string"==typeof e||"number"==typeof e)n+=e;else if("object"==typeof e)if(Array.isArray(e)){var o=e.length;for(t=0;t<o;t++)e[t]&&(f=r(e[t]))&&(n&&(n+=" "),n+=f);}else for(f in e)e[f]&&(n&&(n+=" "),n+=f);return n}function clsx$1(){for(var e,t,f=0,n="",o=arguments.length;f<o;f++)(e=arguments[f])&&(t=r(e))&&(n&&(n+=" "),n+=t);return n}

/**
 * Small wrapper around clsx to preserve Svelte's (weird) handling of falsy values.
 * TODO Svelte 6 revisit this, and likely turn all falsy values into the empty string (what clsx also does)
 * @param  {any} value
 */
function clsx(value) {
	if (typeof value === 'object') {
		return clsx$1(value);
	} else {
		return value ?? '';
	}
}

const whitespace = [...' \t\n\r\f\u00a0\u000b\ufeff'];

/**
 * @param {any} value
 * @param {string | null} [hash]
 * @param {Record<string, boolean>} [directives]
 * @returns {string | null}
 */
function to_class(value, hash, directives) {
	var classname = value == null ? '' : '' + value;

	if (hash) {
		classname = classname ? classname + ' ' + hash : hash;
	}

	if (directives) {
		for (var key of Object.keys(directives)) {
			if (directives[key]) {
				classname = classname ? classname + ' ' + key : key;
			} else if (classname.length) {
				var len = key.length;
				var a = 0;

				while ((a = classname.indexOf(key, a)) >= 0) {
					var b = a + len;

					if (
						(a === 0 || whitespace.includes(classname[a - 1])) &&
						(b === classname.length || whitespace.includes(classname[b]))
					) {
						classname = (a === 0 ? '' : classname.substring(0, a)) + classname.substring(b + 1);
					} else {
						a = b;
					}
				}
			}
		}
	}

	return classname === '' ? null : classname;
}

/**
 *
 * @param {Record<string,any>} styles
 * @param {boolean} important
 */
function append_styles(styles, important = false) {
	var separator = important ? ' !important;' : ';';
	var css = '';

	for (var key of Object.keys(styles)) {
		var value = styles[key];
		if (value != null && value !== '') {
			css += ' ' + key + ': ' + value + separator;
		}
	}

	return css;
}

/**
 * @param {string} name
 * @returns {string}
 */
function to_css_name(name) {
	if (name[0] !== '-' || name[1] !== '-') {
		return name.toLowerCase();
	}
	return name;
}

/**
 * @param {any} value
 * @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [styles]
 * @returns {string | null}
 */
function to_style(value, styles) {
	if (styles) {
		var new_style = '';

		/** @type {Record<string,any> | undefined} */
		var normal_styles;

		/** @type {Record<string,any> | undefined} */
		var important_styles;

		if (Array.isArray(styles)) {
			normal_styles = styles[0];
			important_styles = styles[1];
		} else {
			normal_styles = styles;
		}

		if (value) {
			// strip comments; surrounding whitespace is handled by the trims below (which is much faster than doing it through regex)
			value = String(value)
				.replaceAll(/\/\*.*?\*\//g, '')
				.trim();

			/** @type {boolean | '"' | "'"} */
			var in_str = false;
			var in_apo = 0;
			var in_comment = false;

			var reserved_names = [];

			if (normal_styles) {
				reserved_names.push(...Object.keys(normal_styles).map(to_css_name));
			}
			if (important_styles) {
				reserved_names.push(...Object.keys(important_styles).map(to_css_name));
			}

			var start_index = 0;
			var name_index = -1;

			const len = value.length;
			for (var i = 0; i < len; i++) {
				var c = value[i];

				if (in_comment) {
					if (c === '/' && value[i - 1] === '*') {
						in_comment = false;
					}
				} else if (in_str) {
					if (in_str === c) {
						in_str = false;
					}
				} else if (c === '/' && value[i + 1] === '*') {
					in_comment = true;
				} else if (c === '"' || c === "'") {
					in_str = c;
				} else if (c === '(') {
					in_apo++;
				} else if (c === ')') {
					in_apo--;
				}

				if (!in_comment && in_str === false && in_apo === 0) {
					if (c === ':' && name_index === -1) {
						name_index = i;
					} else if (c === ';' || i === len - 1) {
						if (name_index !== -1) {
							var name = to_css_name(value.substring(start_index, name_index).trim());

							if (!reserved_names.includes(name)) {
								if (c !== ';') {
									i++;
								}

								var property = value.substring(start_index, i).trim();
								new_style += ' ' + property + ';';
							}
						}

						start_index = i + 1;
						name_index = -1;
					}
				}
			}
		}

		if (normal_styles) {
			new_style += append_styles(normal_styles);
		}

		if (important_styles) {
			new_style += append_styles(important_styles, true);
		}

		new_style = new_style.trim();
		return new_style === '' ? null : new_style;
	}

	return value == null ? null : String(value);
}

/** @import { EachItem, EachOutroGroup, EachState, Effect, EffectNodes, MaybeSource, TemplateNode } from '#client' */
/** @import { Batch } from '../../reactivity/batch.js'; */

// When making substantive changes to this file, validate them with the each block stress test:
// https://svelte.dev/playground/1972b2cf46564476ad8c8c6405b23b7b
// This test also exists in this repo, as `packages/svelte/tests/manual/each-stress-test`

/**
 * @param {any} _
 * @param {number} i
 */
function index(_, i) {
	return i;
}

/**
 * Pause multiple effects simultaneously, and coordinate their
 * subsequent destruction. Used in each blocks
 * @param {EachState} state
 * @param {Effect[]} to_destroy
 * @param {null | Node} controlled_anchor
 */
function pause_effects(state, to_destroy, controlled_anchor) {
	/** @type {Effect[]} */
	var done = [];
	var length = to_destroy.length;

	/** @type {EachOutroGroup} */
	var group;

	for (var i = 0; i < length; i++) {
		let effect = to_destroy[i];

		pause_effect(
			effect,
			() => {
				if (group) {
					group.pending.delete(effect);
					group.done.add(effect);

					if (group.pending.size === 0) {
						var groups = /** @type {Set<EachOutroGroup>} */ (state.outrogroups);

						destroy_effects(state, array_from(group.done));
						groups.delete(group);

						if (groups.size === 0) {
							state.outrogroups = null;
						}
					}
				} else {
					done.push(effect);
				}
			},
			false
		);
	}

	if (done.length === length) {
		// If we're in a controlled each block (i.e. the block is the only child of an
		// element), and we are removing all items, _and_ all outros finished synchronously,
		// we can use the fast path — emptying the element and replacing the anchor.
		// Skip the fast path when another batch is still pending on this each block:
		// that batch's keys still reference EachItems in `state.items`, which
		// `destroy_effects` needs to preserve offscreen (see #18610).
		var fast_path = controlled_anchor !== null && state.pending.size === 0;

		if (fast_path) {
			var anchor = /** @type {Element} */ (controlled_anchor);
			var parent_node = /** @type {Element} */ (get_parent_node(anchor));

			clear_text_content(parent_node);
			append_child(parent_node, anchor);

			state.items.clear();
		}

		destroy_effects(state, to_destroy, !fast_path);
	} else {
		group = {
			pending: new Set(to_destroy),
			done: new Set(done)
		};

		// Synchronous outros finished before the group existed.
		for (const effect of done) {
			group.pending.delete(effect);
		}

		(state.outrogroups ??= new Set()).add(group);
	}
}

/**
 * @param {EachState} state
 * @returns {Set<Effect>}
 */
function selected_effects(state) {
	var selected = new Set();
	// The loop-in-a-loop isn't ideal, but we should only hit this in relatively rare cases
	for (const keys of state.pending.values()) {
		for (const key of keys) {
			selected.add(/** @type {EachItem} */ (state.items.get(key)).e);
		}
	}
	return selected;
}

/**
 * @param {EachState} state
 * @param {Effect[]} to_destroy
 * @param {boolean} remove_dom
 */
function destroy_effects(state, to_destroy, remove_dom = true) {
	var preserved_effects = state.pending.size > 0 ? selected_effects(state) : undefined;

	for (var i = 0; i < to_destroy.length; i++) {
		var e = to_destroy[i];

		if (preserved_effects?.has(e)) {
			e.f |= EFFECT_OFFSCREEN;

			const fragment = create_fragment();
			move_effect(e, fragment);

			// `reconcile` expects offscreen items to come after all onscreen items
			if (e !== state.effect.last) {
				link$1(state, e.prev, e.next);
				link$1(state, state.effect.last, e);
				link$1(state, e, null);
			}
		} else {
			destroy_effect(to_destroy[i], remove_dom);
		}
	}
}

/**
 * Whether the item is outroing, i.e. `pause_effects` destroys it (or keeps it offscreen) once its outro is done
 * @param {EachState} state
 * @param {Effect} effect
 */
function is_outroing(state, effect) {
	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) {
			if (group.pending.has(effect) || group.done.has(effect)) return true;
		}
	}

	return false;
}

// we need to handle the case of multiple renderers so we need to use a WeakMap of offscreen anchors rather than a single variable.
// we also need the dom_weak_key since `null` is not a viable WeakKey
/** @type {WeakMap<WeakKey, TemplateNode>} */
var offscreen_anchors = new WeakMap();
var dom_weak_key = {};

/**
 * Returns an anchor node suitable for offscreen rendering.
 * When a custom renderer is active, the anchor must have a parent
 * (so that `getParent()` works), so we place the text node inside
 * a fragment. The result is cached just like the non-renderer path.
 * @returns {TemplateNode}
 */
function get_offscreen_anchor() {
	// not doing it inline to please typescript
	var cached = offscreen_anchors.get(dom_weak_key);
	if (cached) return cached;

	var offscreen_anchor = create_anchor();

	offscreen_anchors.set(dom_weak_key, offscreen_anchor);
	return offscreen_anchor;
}

/**
 * @template V
 * @param {Element | Comment} node The next sibling node, or the parent node if this is a 'controlled' block
 * @param {number} flags
 * @param {() => V[]} get_collection
 * @param {(value: V, index: number) => any} get_key
 * @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>) => void} render_fn
 * @param {null | ((anchor: Node) => void)} fallback_fn
 * @returns {void}
 */
function each(node, flags, get_collection, get_key, render_fn, fallback_fn = null) {
	var anchor = node;

	/** @type {Map<any, EachItem>} */
	var items = new Map();

	var is_controlled = (flags & EACH_IS_CONTROLLED) !== 0;

	if (is_controlled) {
		var parent_node = /** @type {Element} */ (node);

		anchor = /** @type {Text} */ (append_child(parent_node, create_anchor()));
	}

	/** @type {Effect | null} */
	var fallback = null;

	// TODO: ideally we could use derived for runes mode but because of the ability
	// to use a store which can be mutated, we can't do that here as mutating a store
	// will still result in the collection array being the same from the store
	var each_array = derived_safe_equal(() => {
		var collection = get_collection();

		return /** @type {V[]} */ (
			is_array(collection) ? collection : collection == null ? [] : array_from(collection)
		);
	});

	if (DEV) {
		tag(each_array, '{#each ...}');
	}

	/** @type {Map<Batch, Set<any>>} */
	var pending = new Map();

	var first_run = true;

	/**
	 * @param {Batch} batch
	 */
	function commit(batch) {
		if ((state.effect.f & DESTROYED) !== 0) {
			return;
		}

		try {
			state.pending.delete(batch);

			// The effect doesn't necessarily re-run in a batch right before that batch commits
			// (its view of the collection may not have changed), so we read the collection
			// as the committing batch sees it rather than using the most recent block run's result
			var array = get$1(each_array);

			state.fallback = fallback;
			reconcile(state, array, anchor, flags, get_key);

			if (fallback !== null) {
				if (array.length === 0) {
					if ((fallback.f & EFFECT_OFFSCREEN) === 0) {
						resume_effect(fallback);
					} else {
						fallback.f ^= EFFECT_OFFSCREEN;
						move(fallback, null, anchor);
					}
				} else {
					pause_effect(fallback, () => {
						// TODO only null out if no pending batch needs it,
						// otherwise re-add `fallback.fragment` and move the
						// effect into it
						fallback = null;
					});
				}
			}
		} finally {
		}

		destroy_unselected();
	}

	/**
	 * @param {Batch} batch
	 */
	function discard(batch) {
		state.pending.delete(batch);

		if ((state.effect.f & DESTROYED) === 0) {
			destroy_unselected();
		}
	}

	/**
	 * Destroys the offscreen items that no pending batch selects anymore. Offscreen items only exist
	 * for the batches that select them: they were created in their view, or kept for them when a
	 * commit removed them (see `destroy_effects`). A batch stops selecting an item when it's discarded,
	 * or when its block runs again without it. `reconcile` doesn't destroy such an item if it was kept,
	 * as kept items are paused, and it leaves paused items alone (taking them to be outroing)
	 */
	function destroy_unselected() {
		/** @type {Set<Effect> | undefined} */
		var selected;
		var effect = state.effect.last;

		// offscreen items come after all onscreen items (see `destroy_effects`)
		while (effect !== null) {
			var prev = effect.prev;

			// (an offscreen fallback isn't paused, so the next commit shows it or destroys it, see above)
			if ((effect.f & BRANCH_EFFECT) !== 0 && effect !== fallback) {
				if ((effect.f & EFFECT_OFFSCREEN) === 0) break;

				// create lazily to save work in the common case
				selected ??= selected_effects(state);

				if (!selected.has(effect) && !is_outroing(state, effect)) {
					destroy_effect(effect);
				}
			}

			effect = prev;
		}
	}

	var effect = block(() => {
		var array = /** @type {V[]} */ (get$1(each_array));
		var length = array.length;

		var keys = new Set();
		var batch = /** @type {Batch} */ (current_batch);
		var defer = should_defer_append();

		for (var index = 0; index < length; index += 1) {

			var value = array[index];
			var key = get_key(value, index);

			if (DEV) {
				// Check that the key function is idempotent (returns the same value when called twice)
				var key_again = get_key(value, index);
				if (key !== key_again) {
					each_key_volatile(String(index), String(key), String(key_again));
				}
			}

			var item = first_run ? null : items.get(key);

			if (item) {
				// update before reconciliation, to trigger any async updates
				if (item.v) internal_set(item.v, value);
				if (item.i) internal_set(item.i, index);

				if (defer) {
					batch.unskip_effect(item.e);
				}
			} else {
				item = create_item(
					items,
					first_run ? anchor : get_offscreen_anchor(),
					value,
					key,
					index,
					render_fn,
					flags,
					get_collection
				);

				if (!first_run) {
					// until it is committed, the item only exists for the batches that select it
					item.e.f |= EFFECT_OFFSCREEN;
					if (defer) batch.unskip_new_effect(item.e);
				}

				items.set(key, item);
			}

			keys.add(key);
		}

		if (length === 0 && fallback_fn && !fallback) {
			if (first_run) {
				fallback = branch(() => fallback_fn(anchor));
			} else {
				fallback = branch(() => fallback_fn(get_offscreen_anchor()));
				// until it is committed, the fallback only exists for the batches that select it
				fallback.f |= EFFECT_OFFSCREEN;
				if (defer) batch.unskip_new_effect(fallback);
			}
		}

		if (defer && fallback !== null) {
			if (length === 0) {
				batch.unskip_effect(fallback);
			} else {
				batch.skip_effect(fallback);
			}
		}

		if (length > keys.size) {
			if (DEV) {
				validate_each_keys(array, get_key);
			} else {
				// in prod, the additional information isn't printed, so don't bother computing it
				each_key_duplicate('', '', '');
			}
		}

		if (!first_run) {
			pending.set(batch, keys);

			if (defer) {
				for (const [key, item] of items) {
					if (!keys.has(key)) {
						batch.skip_effect(item.e);
					}
				}

				batch.oncommit(commit);
				batch.ondiscard(discard);
			} else {
				commit(batch);
			}
		}

		// When we mount the each block for the first time, the collection won't be
		// connected to this effect as the effect hasn't finished running yet and its deps
		// won't be assigned. However, it's possible that when reconciling the each block
		// that a mutation occurred and it's made the collection MAYBE_DIRTY, so reading the
		// collection again can provide consistency to the reactive graph again as the deriveds
		// will now be `CLEAN`.
		get$1(each_array);
	});

	/** @type {EachState} */
	var state = { effect, flags, items, pending, outrogroups: null, fallback };

	first_run = false;
}

/**
 * Skip past any non-branch effects (which could be created with `createSubscriber`, for example) to find the next branch effect
 * @param {Effect | null} effect
 * @returns {Effect | null}
 */
function skip_to_branch(effect) {
	while (effect !== null && (effect.f & BRANCH_EFFECT) === 0) {
		effect = effect.next;
	}
	return effect;
}

/**
 * Add, remove, or reorder items output by an each block as its input changes
 * @template V
 * @param {EachState} state
 * @param {Array<V>} array
 * @param {Element | Comment | Text} anchor
 * @param {number} flags
 * @param {(value: V, index: number) => any} get_key
 * @returns {void}
 */
function reconcile(state, array, anchor, flags, get_key) {
	var is_animated = (flags & EACH_IS_ANIMATED) !== 0;

	var length = array.length;
	var items = state.items;
	var current = skip_to_branch(state.effect.first);

	/** @type {undefined | Set<Effect>} */
	var seen;

	/** @type {Effect | null} */
	var prev = null;

	/** @type {undefined | Set<Effect>} */
	var to_animate;

	/** @type {Effect[]} */
	var matched = [];

	/** @type {Effect[]} */
	var stashed = [];

	/** @type {V} */
	var value;

	/** @type {any} */
	var key;

	/** @type {Effect | undefined} */
	var effect;

	/** @type {number} */
	var i;

	if (is_animated) {
		for (i = 0; i < length; i += 1) {
			value = array[i];
			key = get_key(value, i);
			effect = /** @type {EachItem} */ (items.get(key)).e;

			// offscreen == coming in now, no animation in that case,
			// else this would happen https://github.com/sveltejs/svelte/issues/17181
			if ((effect.f & EFFECT_OFFSCREEN) === 0) {
				effect.nodes?.a?.measure();
				(to_animate ??= new Set()).add(effect);
			}
		}
	}

	for (i = 0; i < length; i += 1) {
		value = array[i];
		key = get_key(value, i);

		effect = /** @type {EachItem} */ (items.get(key)).e;

		if (state.outrogroups !== null) {
			for (const group of state.outrogroups) {
				group.pending.delete(effect);
				group.done.delete(effect);
			}
		}

		if ((effect.f & INERT) !== 0) {
			resume_effect(effect);
			if (is_animated) {
				effect.nodes?.a?.unfix();
				(to_animate ??= new Set()).delete(effect);
			}
		}

		if ((effect.f & EFFECT_OFFSCREEN) !== 0) {
			effect.f ^= EFFECT_OFFSCREEN;

			if (effect === current) {
				move(effect, null, anchor);
			} else {
				var next = prev ? prev.next : current;

				if (effect === state.effect.last) {
					state.effect.last = effect.prev;
				}

				if (effect.prev) effect.prev.next = effect.next;
				if (effect.next) effect.next.prev = effect.prev;
				link$1(state, prev, effect);
				link$1(state, effect, next);

				move(effect, next, anchor);
				prev = effect;

				matched = [];
				stashed = [];

				current = skip_to_branch(prev.next);
				continue;
			}
		}

		if (effect !== current) {
			if (seen !== undefined && seen.has(effect)) {
				if (matched.length < stashed.length) {
					// more efficient to move later items to the front
					var start = stashed[0];
					var j;

					prev = start.prev;

					var a = matched[0];
					var b = matched[matched.length - 1];

					for (j = 0; j < matched.length; j += 1) {
						move(matched[j], start, anchor);
					}

					for (j = 0; j < stashed.length; j += 1) {
						seen.delete(stashed[j]);
					}

					link$1(state, a.prev, b.next);
					link$1(state, prev, a);
					link$1(state, b, start);

					current = start;
					prev = b;
					i -= 1;

					matched = [];
					stashed = [];
				} else {
					// more efficient to move earlier items to the back
					seen.delete(effect);
					move(effect, current, anchor);

					link$1(state, effect.prev, effect.next);
					link$1(state, effect, prev === null ? state.effect.first : prev.next);
					link$1(state, prev, effect);

					prev = effect;
				}

				continue;
			}

			matched = [];
			stashed = [];

			while (current !== null && current !== effect) {
				(seen ??= new Set()).add(current);
				stashed.push(current);
				current = skip_to_branch(current.next);
			}

			if (current === null) {
				continue;
			}
		}

		if ((effect.f & EFFECT_OFFSCREEN) === 0) {
			matched.push(effect);
		}

		prev = effect;
		current = skip_to_branch(effect.next);
	}

	if (state.outrogroups !== null) {
		for (const group of state.outrogroups) {
			if (group.pending.size === 0) {
				destroy_effects(state, array_from(group.done));
				state.outrogroups?.delete(group);
			}
		}

		if (state.outrogroups.size === 0) {
			state.outrogroups = null;
		}
	}

	if (current !== null || seen !== undefined) {
		/** @type {Effect[]} */
		var to_destroy = [];

		if (seen !== undefined) {
			for (effect of seen) {
				if ((effect.f & INERT) === 0) {
					to_destroy.push(effect);
				}
			}
		}

		while (current !== null) {
			// If the each block isn't inert, then inert effects are currently outroing and will be removed once the transition is finished
			if ((current.f & INERT) === 0 && current !== state.fallback) {
				to_destroy.push(current);
			}

			current = skip_to_branch(current.next);
		}

		var destroy_length = to_destroy.length;

		if (destroy_length > 0) {
			var controlled_anchor = (flags & EACH_IS_CONTROLLED) !== 0 && length === 0 ? anchor : null;

			if (is_animated) {
				// Doing all the reads _then_ all the writes minimises layout flushes.
				// `measure` and `capture_size` are both reads, so they share a loop.
				for (i = 0; i < destroy_length; i += 1) {
					var am = to_destroy[i].nodes?.a;
					am?.measure();
					am?.capture_size();
				}
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_position();
				for (i = 0; i < destroy_length; i += 1) to_destroy[i].nodes?.a?.set_transform();
			}

			pause_effects(state, to_destroy, controlled_anchor);
		}
	}

	if (is_animated) {
		queue_micro_task(() => {
			if (to_animate === undefined) return;
			for (effect of to_animate) {
				effect.nodes?.a?.apply();
			}
		});
	}
}

/**
 * @template V
 * @param {Map<any, EachItem>} items
 * @param {Node} anchor
 * @param {V} value
 * @param {unknown} key
 * @param {number} index
 * @param {(anchor: Node, item: MaybeSource<V>, index: MaybeSource<number>, collection: () => V[]) => void} render_fn
 * @param {number} flags
 * @param {() => V[]} get_collection
 * @returns {EachItem}
 */
function create_item(items, anchor, value, key, index, render_fn, flags, get_collection) {
	var v =
		(flags & EACH_ITEM_REACTIVE) !== 0
			? (flags & EACH_ITEM_IMMUTABLE) === 0
				? mutable_source(value, false, false)
				: source(value)
			: null;

	var i = (flags & EACH_INDEX_REACTIVE) !== 0 ? source(index) : null;

	if (DEV && v) {
		// For tracing purposes, we need to link the source signal we create with the
		// collection + index so that tracing works as intended
		v.trace = () => {
			// eslint-disable-next-line @typescript-eslint/no-unused-expressions
			get_collection()[i?.v ?? index];
		};
	}

	return {
		v,
		i,
		e: branch(() => {
			render_fn(anchor, v ?? value, i ?? index, get_collection);

			return () => {
				items.delete(key);
			};
		})
	};
}

/**
 * @param {Effect} effect
 * @param {Effect | null} next
 * @param {Text | Element | Comment} anchor
 */
function move(effect, next, anchor) {
	if (!effect.nodes) return;

	var node = effect.nodes.start;
	var end = effect.nodes.end;

	var dest =
		next && (next.f & EFFECT_OFFSCREEN) === 0
			? /** @type {EffectNodes} */ (next.nodes).start
			: anchor;

	while (node !== null) {
		var next_node = /** @type {TemplateNode} */ (get_next_sibling(node));
		insert_before(dest, node);

		if (node === end) {
			return;
		}

		node = next_node;
	}
}

/**
 * @param {EachState} state
 * @param {Effect | null} prev
 * @param {Effect | null} next
 */
function link$1(state, prev, next) {
	if (prev === null) {
		state.effect.first = next;
	} else {
		prev.next = next;
	}

	if (next === null) {
		state.effect.last = prev;
	} else {
		next.prev = prev;
	}
}

/**
 * @param {Array<any>} array
 * @param {(item: any, index: number) => string} key_fn
 * @returns {void}
 */
function validate_each_keys(array, key_fn) {
	const keys = new Map();
	const length = array.length;

	for (let i = 0; i < length; i++) {
		const key = key_fn(array[i], i);

		if (keys.has(key)) {
			const a = String(keys.get(key));
			const b = String(i);

			/** @type {string | null} */
			let k = String(key);
			if (k.startsWith('[object ')) k = null;

			each_key_duplicate(a, b, k);
		}

		keys.set(key, i);
	}
}

/** @import { DevStackEntry, Effect, TemplateNode } from '#client' */
/** @import {} from 'trusted-types' */

/**
 * Assigns the location of the `{@html ...}` tag to the top-level elements it created,
 * which also prevents the surrounding template from assigning its locations to them
 * @param {Effect} effect
 * @param {DevStackEntry | null} parent
 * @param {[string, number, number]} loc
 */
function assign_locations(effect, parent, loc) {
	if (effect.nodes === null) return;

	/** @type {TemplateNode | null} */
	var node = effect.nodes.start;

	while (node !== null) {
		if (node.nodeType === ELEMENT_NODE) {
			set_dev_metadata(
				/** @type {Element} */ (node),
				{ file: loc[0], line: loc[1], column: loc[2] },
				parent
			);
		}

		if (node === effect.nodes.end) break;
		node = get_next_sibling(node);
	}
}

/**
 * @param {Element | Text | Comment} node
 * @param {() => string | TrustedHTML} get_value
 * @param {boolean} [is_controlled]
 * @param {boolean} [svg]
 * @param {boolean} [mathml]
 * @param {boolean} [skip_warning]
 * @param {[string, number, number]} [location] the filename, line and column of the tag
 * @returns {void}
 */
function html(
	node,
	get_value,
	is_controlled = false,
	svg = false,
	mathml = false,
	skip_warning = false,
	location
) {
	var anchor = node;
	var parent = DEV ? dev_stack : null;

	/** @type {string | TrustedHTML} */
	var value = '';

	if (is_controlled) {
		var parent_node = /** @type {Element} */ (node);
	}

	template_effect(() => {
		var effect = /** @type {Effect} */ (active_effect);

		if (value === (value = get_value() ?? '')) {
			return;
		}

		if (is_controlled && !hydrating) {
			// When @html is the only child, use innerHTML directly.
			// This also handles contenteditable, where the user may delete the anchor comment.
			effect.nodes = null;
			set_inner_html(parent_node, /** @type {string} */ (value));

			if (value !== '') {
				assign_nodes(
					/** @type {TemplateNode} */ (get_first_child(parent_node)),
					/** @type {TemplateNode} */ (get_last_child(parent_node))
				);

				if (DEV && location) assign_locations(effect, parent, location);
			}

			return;
		}

		if (effect.nodes !== null) {
			remove_effect_dom(effect.nodes.start, /** @type {TemplateNode} */ (effect.nodes.end));
			effect.nodes = null;
		}

		if (value === '') return;

		// Don't use create_fragment_with_script_from_html here because that would mean script tags are executed.
		// @html is basically `.innerHTML = ...` and that doesn't execute scripts either due to security reasons.
		// Use a <template>, <svg>, or <math> wrapper depending on context. If value is a TrustedHTML object,
		// it will be assigned directly to innerHTML without coercion — this allows {@html policy.createHTML(...)} to work.
		var ns = svg ? NAMESPACE_SVG : mathml ? NAMESPACE_MATHML : undefined;
		var wrapper = /** @type {HTMLTemplateElement | SVGElement | MathMLElement} */ (
			create_element(svg ? 'svg' : mathml ? 'math' : 'template', ns)
		);
		set_inner_html(wrapper, /** @type {any} */ (value));

		/** @type {DocumentFragment | Element} */
		var node = svg || mathml ? wrapper : /** @type {HTMLTemplateElement} */ (wrapper).content;

		assign_nodes(
			/** @type {TemplateNode} */ (get_first_child(node)),
			/** @type {TemplateNode} */ (get_last_child(node))
		);

		if (DEV && location) assign_locations(effect, parent, location);

		if (svg || mathml) {
			while (get_first_child(node)) {
				insert_before(anchor, /** @type {TemplateNode} */ (get_first_child(node)));
			}
		} else {
			insert_before(anchor, node);
		}
	});
}

/**
 * @param {any} store
 * @param {string} name
 */
function validate_store(store, name) {
	if (store != null && typeof store.subscribe !== 'function') {
		store_invalid_shape(name);
	}
}

/**
 * @template T
 * @param {T} snippet
 * @param {boolean} [optional]
 * @returns {T}
 */
function validate_snippet(snippet, optional = false) {
	if (snippet == null) {
		if (!optional) {
			invalid_snippet_nullish();
		}
	} else if (
		typeof snippet !== 'function' ||
		snippet === Function.prototype.call ||
		snippet === Function.prototype.apply ||
		snippet === Function.prototype.bind
	) {
		invalid_snippet();
	}

	return snippet;
}

/**
 * @template {(...args: any[]) => unknown} T
 * @param {T} fn
 */
function prevent_snippet_stringification(fn) {
	fn.toString = () => {
		snippet_without_render_tag();
		return '';
	};
	return fn;
}

/** @import { Renderer } from '../../custom-renderer/types.js' */
/** @import { Snippet } from 'svelte' */
/** @import { TemplateNode } from '#client' */
/** @import { Getters } from '#shared' */

/**
 * @template {(node: TemplateNode, ...args: any[]) => void} SnippetFn
 * @param {TemplateNode} node
 * @param {() => SnippetFn | null | undefined} get_snippet
 * @param {(() => any)[]} args
 * @returns {void}
 */
function snippet(node, get_snippet, ...args) {
	var branches = new BranchManager(node);

	block(() => {
		const snippet = get_snippet() ?? null;

		if (DEV) {
			validate_snippet(snippet);
		}

		branches.ensure(snippet, snippet && ((anchor) => snippet(anchor, ...args)));
	}, EFFECT_TRANSPARENT);
}

/**
 * In development, wrap the snippet function so that it passes validation, and so that the
 * correct component context is set for ownership checks
 * @param {any} component
 * @param {(node: TemplateNode, ...args: any[]) => void} fn
 */
function wrap_snippet(component, fn) {
	const snippet = (/** @type {TemplateNode} */ node, /** @type {any[]} */ ...args) => {
		var previous_component_function = dev_current_component_function;
		set_dev_current_component_function(component);

		try {
			return fn(node, ...args);
		} finally {
			set_dev_current_component_function(previous_component_function);
		}
	};

	prevent_snippet_stringification(snippet);

	return snippet;
}

/** @import { TemplateNode, Dom } from '#client' */

/**
 * @template P
 * @template {(props: P) => void} C
 * @param {TemplateNode} node
 * @param {() => C} get_component
 * @param {(anchor: TemplateNode, component: C) => Dom | void} render_fn
 * @returns {void}
 */
function component(node, get_component, render_fn) {

	var branches = new BranchManager(node);

	block(() => {
		var component = get_component() ?? null;

		branches.ensure(component, component && ((target) => render_fn(target, component)));
	}, EFFECT_TRANSPARENT);
}

/** @import { Raf } from '#client' */

const now = () => performance.now() ;

/** @type {Raf} */
const raf = {
	// don't access requestAnimationFrame eagerly outside method
	// this allows basic testing of user code without JSDOM
	// bunder will eval and remove ternary when the user's app is built
	tick: /** @param {any} _ */ (_) => {

		return (requestAnimationFrame )(_);
	},
	now: () => now(),
	tasks: new Set()
};

/** @import { TaskCallback, Task, TaskEntry } from '#client' */

// TODO move this into timing.js where it probably belongs

/**
 * @returns {void}
 */
function run_tasks() {
	// use `raf.now()` instead of the `requestAnimationFrame` callback argument, because
	// otherwise things can get wonky https://github.com/sveltejs/svelte/pull/14541
	const now = raf.now();

	raf.tasks.forEach((task) => {
		if (!task.c(now)) {
			raf.tasks.delete(task);
			task.f();
		}
	});

	if (raf.tasks.size !== 0) {
		raf.tick(run_tasks);
	}
}

/**
 * Creates a new task that runs on each raf frame
 * until it returns a falsy value or is aborted
 * @param {TaskCallback} callback
 * @returns {Task}
 */
function loop(callback) {
	/** @type {TaskEntry} */
	let task;

	if (raf.tasks.size === 0) {
		raf.tick(run_tasks);
	}

	return {
		promise: new Promise((fulfill) => {
			raf.tasks.add((task = { c: callback, f: fulfill }));
		}),
		abort() {
			raf.tasks.delete(task);
		}
	};
}

/** @import { AnimateFn, Animation, AnimationConfig, EachItem, Effect, EffectNodes, TransitionFn, TransitionManager } from '#client' */

/**
 * @param {Element} element
 * @param {'introstart' | 'introend' | 'outrostart' | 'outroend'} type
 * @returns {void}
 */
function dispatch_event(element, type) {
	without_reactive_context(() => {
		element.dispatchEvent(new CustomEvent(type));
	});
}

/**
 * Converts a property to the camel-case format expected by Element.animate(), KeyframeEffect(), and KeyframeEffect.setKeyframes().
 * @param {string} style
 * @returns {string}
 */
function css_property_to_camelcase(style) {
	// in compliance with spec
	if (style === 'float') return 'cssFloat';
	if (style === 'offset') return 'cssOffset';

	// do not rename custom @properties
	if (style.startsWith('--')) return style;

	const parts = style.split('-');
	if (parts.length === 1) return parts[0];
	return (
		parts[0] +
		parts
			.slice(1)
			.map(/** @param {any} word */ (word) => word[0].toUpperCase() + word.slice(1))
			.join('')
	);
}

/**
 * @param {string} css
 * @returns {Keyframe}
 */
function css_to_keyframe(css) {
	/** @type {Keyframe} */
	const keyframe = {};
	const parts = css.split(';');
	for (const part of parts) {
		const [property, value] = part.split(':');
		if (!property || value === undefined) break;

		const formatted_property = css_property_to_camelcase(property.trim());
		keyframe[formatted_property] = value.trim();
	}
	return keyframe;
}

/** @param {number} t */
const linear$2 = (t) => t;

/**
 * Called inside block effects as `$.transition(...)`. This creates a transition manager and
 * attaches it to the current effect — later, inside `pause_effect` and `resume_effect`, we
 * use this to create `intro` and `outro` transitions.
 * @template P
 * @param {number} flags
 * @param {HTMLElement} element
 * @param {() => TransitionFn<P | undefined>} get_fn
 * @param {(() => P) | null} get_params
 * @returns {void}
 */
function transition(flags, element, get_fn, get_params) {
	var is_intro = (flags & TRANSITION_IN) !== 0;
	var is_outro = (flags & TRANSITION_OUT) !== 0;
	var is_both = is_intro && is_outro;
	var is_global = (flags & TRANSITION_GLOBAL) !== 0;

	/** @type {'in' | 'out' | 'both'} */
	var direction = is_both ? 'both' : is_intro ? 'in' : 'out';

	/** @type {AnimationConfig | ((opts: { direction: 'in' | 'out' }) => AnimationConfig) | undefined} */
	var current_options;

	var inert = element.inert;

	/**
	 * The default overflow style, stashed so we can revert changes during the transition
	 * that are necessary to work around a Safari <18 bug
	 * TODO 6.0 remove this, if older versions of Safari have died out enough
	 */
	var overflow = element.style.overflow;

	/** @type {Animation | undefined} */
	var intro;

	/** @type {Animation | undefined} */
	var outro;

	function get_options() {
		return without_reactive_context(() => {
			// If a transition is still ongoing, we use the existing options rather than generating
			// new ones. This ensures that reversible transitions reverse smoothly, rather than
			// jumping to a new spot because (for example) a different `duration` was used
			return (current_options ??= get_fn()(element, get_params?.() ?? /** @type {P} */ ({}), {
				direction
			}));
		});
	}

	/** @type {TransitionManager} */
	var transition = {
		is_global,
		in() {
			element.inert = inert;

			if (!is_intro) {
				outro?.abort();
				outro?.reset?.();
				return;
			}

			if (!is_outro) {
				// if we intro then outro then intro again, we want to abort the first intro,
				// if it's not a bidirectional transition
				intro?.abort();
			}

			intro = animate(
				element,
				get_options(),
				outro,
				1,
				() => {
					dispatch_event(element, 'introstart');
				},
				() => {
					dispatch_event(element, 'introend');

					// Ensure we cancel the animation to prevent leaking
					intro?.abort();
					intro = current_options = undefined;

					element.style.overflow = overflow;
				}
			);
		},
		out(fn) {
			if (!is_outro) {
				fn?.();
				current_options = undefined;
				return;
			}

			element.inert = true;

			outro = animate(
				element,
				get_options(),
				intro,
				0,
				() => {
					dispatch_event(element, 'outrostart');
				},
				() => {
					dispatch_event(element, 'outroend');
					fn?.();
				}
			);
		},
		stop: () => {
			intro?.abort();
			outro?.abort();
		}
	};

	var e = /** @type {Effect & { nodes: EffectNodes }} */ (active_effect);

	(e.nodes.t ??= []).push(transition);

	// if this is a local transition, we only want to run it if the parent (branch) effect's
	// parent (block) effect is where the state change happened. we can determine that by
	// looking at whether the block effect is currently initializing
	if (is_intro && should_intro) {
		var run = is_global;

		if (!run) {
			var block = /** @type {Effect | null} */ (e.parent);

			// skip over transparent blocks (e.g. snippets, else-if blocks)
			while (block && (block.f & EFFECT_TRANSPARENT) !== 0) {
				while ((block = block.parent)) {
					if ((block.f & BLOCK_EFFECT) !== 0) break;
				}
			}

			run = !block || (block.f & REACTION_RAN) !== 0;
		}

		if (run) {
			effect(() => {
				untrack(() => transition.in());
			});
		}
	}
}

/**
 * Animates an element, according to the provided configuration
 * @param {Element} element
 * @param {AnimationConfig | ((opts: { direction: 'in' | 'out' }) => AnimationConfig)} options
 * @param {Animation | undefined} counterpart The corresponding intro/outro to this outro/intro
 * @param {number} t2 The target `t` value — `1` for intro, `0` for outro
 * @param {(() => void)} on_begin Called just before beginning the animation
 * @param {(() => void)} on_finish Called after successfully completing the animation
 * @returns {Animation}
 */
function animate(element, options, counterpart, t2, on_begin, on_finish) {
	var is_intro = t2 === 1;
	var aborted = false;

	if (is_function(options)) {
		// In the case of a deferred transition (such as `crossfade`), `option` will be
		// a function rather than an `AnimationConfig`. We need to call this function
		// once the DOM has been updated...
		/** @type {Animation} */
		var a;

		queue_micro_task(() => {
			if (aborted) return;
			var o = options({ direction: is_intro ? 'in' : 'out' });
			a = animate(element, o, counterpart, t2, on_begin, on_finish);
		});

		// ...but we want to do so without using `async`/`await` everywhere, so
		// we return a facade that allows everything to remain synchronous
		return {
			abort: () => {
				aborted = true;
				a?.abort();
			},
			deactivate: () => a?.deactivate(),
			reset: () => a?.reset(),
			t: () => a?.t() ?? 1 - t2
		};
	}

	counterpart?.deactivate();

	const { delay = 0, duration = 0, css, tick, easing = linear$2 } = options ?? {};

	/** @type {globalThis.Animation} */
	var animation;

	var get_t = () => 1 - t2;

	function finish() {
		get_t = () => t2;
		tick?.(t2, 1 - t2);
		on_finish();
	}

	function start() {
		on_begin();

		// for bidirectional transitions, we start from the current position,
		// rather than doing a full intro/outro
		var t1 = counterpart?.t() ?? 1 - t2;
		counterpart?.abort();

		var delta = t2 - t1;
		var d = duration * Math.abs(delta);

		// Treat NaN (e.g. from a zero-size FLIP rect) like a zero-duration animation.
		if (!d) {
			if (css && !is_intro) {
				var keyframe = css_to_keyframe(css(t2, 1 - t2));
				animation = element.animate([keyframe], { duration: 0, fill: 'forwards' });
			}

			finish();
			return;
		}

		var keyframes = [];

		/**
		 * Whether or not the CSS includes `overflow: hidden`, in which case we need to
		 * add it as an inline style to work around a Safari <18 bug
		 * TODO 6.0 remove this, if possible
		 */
		var needs_overflow_hidden = false;

		if (css) {
			var n = Math.ceil(d / (1000 / 60)); // `n` must be an integer, or we risk missing the `t2` value

			for (var i = 0; i <= n; i += 1) {
				var t = t1 + delta * easing(i / n);
				var styles = css_to_keyframe(css(t, 1 - t));
				keyframes.push(styles);

				needs_overflow_hidden ||= styles.overflow === 'hidden';
			}
		}

		if (needs_overflow_hidden) {
			/** @type {HTMLElement} */ (element).style.overflow = 'hidden';
		}

		get_t = () => {
			var time = /** @type {number} */ (
				/** @type {globalThis.Animation} */ (animation).currentTime
			);

			return t1 + delta * easing(time / d);
		};

		if (tick) {
			loop(() => {
				if (animation.playState !== 'running') return false;

				var t = get_t();
				tick(t, 1 - t);

				return true;
			});
		}

		animation = element.animate(keyframes, { duration: d, fill: 'forwards' });
		animation.onfinish = finish;
	}

	if (!duration && !delay) {
		start();
	} else {
		// wait a microtask before applying the initial styles and creating the dummy animation,
		// so that transitions created in the same batch (e.g. on nested elements) all measure
		// the DOM first (#18421). this still happens before the next paint, so the element
		// won't be rendered without styles applied (#14732)
		queue_micro_task(() => {
			if (aborted) return;

			var keyframes = [];

			if (is_intro && counterpart === undefined) {
				if (tick) {
					tick(0, 1); // TODO put in nested effect, to avoid interleaved reads/writes?
				}

				if (css) {
					var styles = css_to_keyframe(css(0, 1));
					keyframes.push(styles, styles);
				}
			}

			// create a dummy animation that lasts as long as the delay (but with whatever devtools
			// multiplier is in effect). in the common case that it is `0`, we keep it anyway so that
			// the CSS keyframes aren't created until the DOM is updated
			//
			// fill forwards to prevent the element from rendering without styles applied
			// see https://github.com/sveltejs/svelte/issues/14732
			animation = element.animate(keyframes, { duration: delay, fill: 'forwards' });

			animation.onfinish = () => {
				// remove dummy animation from the stack to prevent conflict with main animation
				animation.cancel();
				start();
			};
		});
	}

	return {
		abort: () => {
			aborted = true;

			if (animation) {
				animation.cancel();
				// This prevents memory leaks in Chromium
				animation.effect = null;
				// This prevents onfinish to be launched after cancel(),
				// which can happen in some rare cases
				// see https://github.com/sveltejs/svelte/issues/13681
				animation.onfinish = noop;
			}
		},
		deactivate: () => {
			on_finish = noop;
		},
		reset: () => {
			if (t2 === 0) {
				tick?.(1, 0);
			}
		},
		t: () => get_t()
	};
}

/** @import { ActionPayload } from '#client' */

/**
 * @template P
 * @param {Element} dom
 * @param {(dom: Element, value?: P) => ActionPayload<P>} action
 * @param {() => P} [get_value]
 * @returns {void}
 */
function action(dom, action, get_value) {
	effect(() => {
		var payload = untrack(() => action(dom, get_value?.()) || {});

		if (get_value && payload?.update) {
			var inited = false;
			/** @type {P} */
			var prev = /** @type {any} */ ({}); // initialize with something so it's never equal on first run

			render_effect(() => {
				var value = get_value();

				// Action's update method is coarse-grained, i.e. when anything in the passed value changes, update.
				// This works in legacy mode because of mutable_source being updated as a whole, but when using $state
				// together with actions and mutation, it wouldn't notice the change without a deep read.
				deep_read_state(value);

				if (inited && safe_not_equal(prev, value)) {
					prev = value;
					/** @type {Function} */ (payload.update)(value);
				}
			});

			inited = true;
		}

		if (payload?.destroy) {
			return () => /** @type {Function} */ (payload.destroy)();
		}
	});
}

/**
 * @param {Element} dom
 * @param {boolean | number} is_html
 * @param {string | null} value
 * @param {string} [hash]
 * @param {Record<string, any>} [prev_classes]
 * @param {Record<string, any>} [next_classes]
 * @returns {Record<string, boolean> | undefined}
 */
function set_class(dom, is_html, value, hash, prev_classes, next_classes) {
	var prev = /** @type {any} */ (dom)[CLASS_CACHE];

	if (
		prev !== value ||
		prev === undefined || // for edge case of `class={undefined}`
		// custom renderers only deal in attributes, so rather than toggling individual classes
		// (which would mean editing the `class` attribute), always set the whole thing
		(custom_renderers_flag )
	) {
		var next_class_name = to_class(value, hash, next_classes);

		{
			// Removing the attribute when the value is only an empty string causes
			// performance issues vs simply making the className an empty string. So
			// we should only remove the class if the value is nullish
			// and there no hash/directives :
			if (next_class_name == null) {
				remove_attribute(dom, 'class');
			} else if (is_html) {
				dom.className = next_class_name;
			} else {
				set_attribute$1(dom, 'class', next_class_name);
			}
		}

		/** @type {any} */ (dom)[CLASS_CACHE] = value;
	} else if (next_classes && prev_classes !== next_classes) {
		for (var key in next_classes) {
			var is_present = !!next_classes[key];

			if (prev_classes == null || is_present !== !!prev_classes[key]) {
				class_list_toggle(/** @type {HTMLElement} */ (dom), key, is_present);
			}
		}
	}

	return next_classes;
}

/**
 * @param {Element & ElementCSSInlineStyle} dom
 * @param {Record<string, any>} prev
 * @param {Record<string, any>} next
 * @param {string} [priority]
 */
function update_styles(dom, prev = {}, next, priority) {
	for (var key in next) {
		var value = next[key];

		if (prev[key] !== value) {
			if (next[key] == null) {
				style_remove_property(/** @type {HTMLElement} */ (dom), key);
			} else {
				style_set_property(/** @type {HTMLElement} */ (dom), key, value, priority);
			}
		}
	}
}

/**
 * @param {Element & ElementCSSInlineStyle} dom
 * @param {string | null} value
 * @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [prev_styles]
 * @param {Record<string, any> | [Record<string, any>, Record<string, any>]} [next_styles]
 */
function set_style(dom, value, prev_styles, next_styles) {
	var prev = /** @type {any} */ (dom)[STYLE_CACHE];

	// Custom renderers only deal in attributes, so rather than updating individual properties
	// (which would mean parsing and editing the `style` attribute), always set the whole thing
	if (prev !== value || (custom_renderers_flag )) {
		var next_style_attr = to_style(value, next_styles);

		{
			if (next_style_attr == null) {
				remove_attribute(dom, 'style');
			} else {
				set_css_text(/** @type {HTMLElement} */ (dom), next_style_attr);
			}
		}

		/** @type {any} */ (dom)[STYLE_CACHE] = value;
	} else if (next_styles) {
		if (Array.isArray(next_styles)) {
			update_styles(dom, prev_styles?.[0], next_styles[0]);
			update_styles(dom, prev_styles?.[1], next_styles[1], 'important');
		} else {
			update_styles(dom, prev_styles, next_styles);
		}
	}

	return next_styles;
}

/** @import { Batch } from '../../../reactivity/batch.js' */

/**
 * Sets the `selected` attribute on an option so form reset can restore it.
 * @param {HTMLOptionElement} option
 * @param {boolean} selected
 */
function set_selected(option, selected) {

	if (selected) {
		// The selected option could've changed via user selection, and
		// setting the value without this check would set it back.
		if (!has_attribute(option, 'selected')) {
			set_attribute$1(option, 'selected', '');
		}
	} else {
		remove_attribute(option, 'selected');
	}
}

/**
 * Marks the options matching `__defaultValue` as selected. Without `preserve`
 * a newly matching option gets selected, as an inserted `<option selected>` would.
 * @param {HTMLSelectElement} select
 * @param {boolean} preserve
 */
function apply_default_select_value(select, preserve) {
	// @ts-expect-error
	var value = select.__defaultValue;
	var multiple = select.multiple;
	var values = multiple ? (value ?? []) : null;

	if (multiple && !is_array(values)) return;

	var index = select.selectedIndex;
	var selected = preserve && multiple ? new Set(select.selectedOptions) : null;

	for (var option of select.options) {
		var option_value = get_option_value(option);
		set_selected(
			option,
			multiple ? /** @type {any[]} */ (values).includes(option_value) : is(option_value, value)
		);
	}

	if (!preserve) return;

	if (selected !== null) {
		for (option of select.options) {
			var was_selected = selected.has(option);
			if (option.selected !== was_selected) option.selected = was_selected;
		}
	} else if (select.selectedIndex !== index) {
		select.selectedIndex = index;
	}
}

/**
 * Selects the correct option(s) (depending on whether this is a multiple select)
 * @template V
 * @param {HTMLSelectElement} select
 * @param {V} value
 * @param {boolean} mounting
 */
function select_option(select, value, mounting = false) {
	if (select.multiple) {
		// If value is null or undefined, keep the selection as is
		if (value == undefined) {
			return;
		}

		// If not an array, warn and keep the selection as is
		if (!is_array(value)) {
			return select_multiple_invalid_value();
		}

		// Otherwise, update the selection
		for (var option of select.options) {
			option.selected = value.includes(get_option_value(option));
		}

		return;
	}

	for (option of select.options) {
		var option_value = get_option_value(option);
		if (is(option_value, value)) {
			option.selected = true;
			return;
		}
	}

	if (!mounting || value !== undefined) {
		select.selectedIndex = -1; // no option should be selected
	}
}

/**
 * Sets up a mutation observer to sync the current selection
 * and default to the dom when the options change, for example
 * when they are inside an `#each` block. Called once per `<select>`,
 * by the compiled output or by `attribute_effect` for spreads.
 * @param {HTMLSelectElement} select
 */
function init_select(select) {
	var observer = new MutationObserver((entries) => {
		// Mutations related to `<selectedcontent>` can never affect the option list.
		// Reacting to them could revert a user-initiated selection change, because the
		// records are delivered as soon as any listener returns (e.g. a delegated `input`
		// handler), which can happen before the `change` handler has updated `__value`
		if (entries.every(is_selectedcontent_mutation)) return;

		if ('__defaultValue' in select) {
			apply_default_select_value(select, false);
		}

		if ('__value' in select) {
			select_option(select, select.__value);
		}
		// Deliberately don't update the potential binding value,
		// the model should be preserved unless explicitly changed
	});

	observer.observe(select, {
		// Listen to option element changes
		childList: true,
		subtree: true, // because of <optgroup>
		// Listen to option element value attribute changes
		// (doesn't get notified of select value changes,
		// because that property is not reflected as an attribute)
		attributes: true,
		attributeFilter: ['value']
	});

	teardown(() => {
		observer.disconnect();
	});
}

/**
 * @param {HTMLSelectElement} select
 * @param {() => unknown} get
 * @param {(value: unknown) => void} set
 * @returns {void}
 */
function bind_select_value(select, get, set = get) {
	var batches = new WeakSet();
	var mounting = true;

	listen_to_event_and_reset_event(select, 'change', (is_reset) => {
		var query = is_reset ? '[selected]' : ':checked';
		/** @type {unknown} */
		var value;

		if (select.multiple) {
			value = [].map.call(select.querySelectorAll(query), get_option_value);
		} else {
			/** @type {HTMLOptionElement | null} */
			var selected_option =
				select.querySelector(query) ??
				// will fall back to first non-disabled option if no option is selected
				select.querySelector('option:not([disabled])');
			value = selected_option && get_option_value(selected_option);
		}

		set(value);

		// @ts-ignore
		select.__value = value;

		if (current_batch !== null) {
			batches.add(current_batch);
		}
	});

	// Needs to be an effect, not a render_effect, so that in case of each loops the logic runs after the each block has updated
	effect(() => {
		var value = get();

		if (select === document.activeElement) {
			// Don't update the <select> if it is focused. We can get here if, for example,
			// an update is deferred because of async work depending on the select:
			//
			// <select bind:value={selected}>...</select>
			// <p>{await find(selected)}</p>
			if (batches.has(/** @type {Batch} */ (view_batch))) {
				return;
			}
		}

		select_option(select, value, mounting);

		// Mounting and value undefined -> take selection from dom
		if (mounting && value === undefined) {
			/** @type {HTMLOptionElement | null} */
			var selected_option = select.querySelector(':checked');
			if (selected_option !== null) {
				value = get_option_value(selected_option);
				set(value);
			}
		}

		// @ts-ignore
		select.__value = value;
		mounting = false;
	});
}

/** @param {HTMLOptionElement} option */
function get_option_value(option) {
	// __value only exists if the <option> has a value attribute
	if ('__value' in option) {
		return option.__value;
	} else {
		return option.value;
	}
}

/**
 * Returns `true` if the mutation stems from the browser mirroring the selected
 * option's content into `<selectedcontent>`, or from us replacing the
 * `<selectedcontent>` element with a clone of itself
 * @param {MutationRecord} entry
 */
function is_selectedcontent_mutation(entry) {
	if (/** @type {Element} */ (entry.target).closest('selectedcontent') !== null) {
		return true;
	}

	if (entry.type === 'childList') {
		var nodes = [...entry.addedNodes, ...entry.removedNodes];
		return nodes.length > 0 && nodes.every((node) => node.nodeName === 'SELECTEDCONTENT');
	}

	return false;
}

/** @import { Effect } from '#client' */
/** @import { Blocker } from '../../reactivity/async.js' */

const IS_CUSTOM_ELEMENT = Symbol('is custom element');
const IS_HTML = Symbol('is html');

/**
 * The value/checked attribute in the template actually corresponds to the defaultValue property, so we need
 * to remove it upon hydration to avoid a bug when someone resets the form value.
 * @param {HTMLInputElement} input
 * @returns {void}
 */
function remove_input_defaults(input) {
	return;
}

/**
 * @param {Element} element
 * @param {string} attribute
 * @param {string | null} value
 * @param {boolean} [skip_warning]
 */
function set_attribute(element, attribute, value, skip_warning) {
	var attributes = get_attributes(element);

	var previous = attributes[attribute];
	if (previous === (attributes[attribute] = value)) return;

	if (value == null) {
		remove_attribute(element, attribute);
	} else if (typeof value !== 'string' && get_setters(element).has(attribute)) {
		// @ts-ignore
		element[attribute] = value;
	} else {
		set_attribute$1(element, attribute, value);
	}
}

/**
 *
 * @param {Element} element
 */
function get_attributes(element) {
	return /** @type {Record<string | symbol, unknown>} **/ (
		/** @type {any} */ (element)[ATTRIBUTES_CACHE] ??= {
			[IS_CUSTOM_ELEMENT]: node_name(element).includes('-'),
			[IS_HTML]: element.namespaceURI === NAMESPACE_HTML
		}
	);
}

/** @type {Map<string, Set<string>>} */
var setters_cache = new Map();

/** @param {Element} element */
function get_setters(element) {
	var is = get_attribute(element, 'is');
	var cache_key = is || node_name(element);
	var setters = setters_cache.get(cache_key);
	if (setters) return setters;
	setters = new Set();

	// an unregistered custom element can gain setters when it upgrades
	if (
		!customElements ||
		!(is || cache_key.includes('-')) ||
		customElements.get(is || cache_key.toLowerCase())
	) {
		setters_cache.set(cache_key, setters);
	}

	var descriptors;
	var proto = element; // In the case of custom elements there might be setters on the instance
	var element_proto = Element.prototype;

	// Stop at Element, from there on there's only unnecessary (and dangerous, like innerHTML) setters we're not interested in
	// Do not use constructor.name here as that's unreliable in some browser environments
	while (element_proto !== proto) {
		descriptors = get_descriptors(proto);

		for (var key in descriptors) {
			if (
				descriptors[key].set &&
				// better safe than sorry, we don't want spread attributes to mess with HTML content
				key !== 'innerHTML' &&
				key !== 'textContent' &&
				key !== 'innerText'
			) {
				setters.add(key);
			}
		}

		proto = get_prototype_of(proto);
	}

	return setters;
}

/** @import { Batch } from '../../../reactivity/batch.js' */

/**
 * @param {HTMLInputElement} input
 * @param {() => unknown} get
 * @param {(value: unknown) => void} set
 * @returns {void}
 */
function bind_value(input, get, set = get) {
	var batches = new WeakSet();

	listen_to_event_and_reset_event(input, 'input', async (is_reset) => {
		if (DEV && input.type === 'checkbox') {
			// TODO should this happen in prod too?
			bind_invalid_checkbox_value();
		}

		/** @type {any} */
		var value = is_reset ? input.defaultValue : input.value;
		value = is_numberlike_input(input) ? to_number(value) : value;
		set(value);

		if (current_batch !== null) {
			batches.add(current_batch);
		}

		// Because `{#each ...}` blocks work by updating sources inside the flush,
		// we need to wait a tick before checking to see if we should forcibly
		// update the input and reset the selection state
		await tick();

		// Respect any validation in accessors
		if (value !== (value = get())) {
			var start = input.selectionStart;
			var end = input.selectionEnd;
			var length = input.value.length;

			// the value is coerced on assignment
			input.value = value ?? '';

			// Restore selection
			if (end !== null) {
				var new_length = input.value.length;
				// If cursor was at end and new input is longer, move cursor to new end
				if (start === end && end === length && new_length > length) {
					input.selectionStart = new_length;
					input.selectionEnd = new_length;
				} else {
					input.selectionStart = start;
					input.selectionEnd = Math.min(end, new_length);
				}
			}
		}
	});

	if (
		// If we are hydrating and the value has since changed,
		// then use the updated value from the input instead.
		// If defaultValue is set, then value == defaultValue
		// TODO Svelte 6: remove input.value check and set to empty string?
		(untrack(get) == null && input.value)
	) {
		set(is_numberlike_input(input) ? to_number(input.value) : input.value);

		if (current_batch !== null) {
			batches.add(current_batch);
		}
	}

	render_effect(() => {
		if (DEV && input.type === 'checkbox') {
			// TODO should this happen in prod too?
			bind_invalid_checkbox_value();
		}

		var value = get();

		if (input === document.activeElement) {
			// Never rewrite the contents of a focused input. We can get here if, for example,
			// an update is deferred because of async work depending on the input:
			//
			// <input bind:value={query}>
			// <p>{await find(query)}</p>
			if (batches.has(/** @type {Batch} */ (view_batch))) {
				return;
			}
		}

		if (is_numberlike_input(input) && value === to_number(input.value)) {
			// handles 0 vs 00 case (see https://github.com/sveltejs/svelte/issues/9959)
			return;
		}

		if (input.type === 'date' && !value && !input.value) {
			// Handles the case where a temporarily invalid date is set (while typing, for example with a leading 0 for the day)
			// and prevents this state from clearing the other parts of the date input (see https://github.com/sveltejs/svelte/issues/7897)
			return;
		}

		// don't set the value of the input if it's the same to allow
		// minlength to work properly
		if (value !== input.value) {
			// @ts-expect-error the value is coerced on assignment
			input.value = value ?? '';
		}
	});
}

/** @type {Set<HTMLInputElement[]>} */
const pending = new Set();

/**
 * @param {HTMLInputElement[]} inputs
 * @param {null | [number]} group_index
 * @param {HTMLInputElement} input
 * @param {() => unknown} get
 * @param {(value: unknown) => void} set
 * @returns {void}
 */
function bind_group(inputs, group_index, input, get, set = get) {
	var is_checkbox = input.getAttribute('type') === 'checkbox';
	var binding_group = inputs;

	if (group_index !== null) {
		for (var index of group_index) {
			// @ts-expect-error
			binding_group = binding_group[index] ??= [];
		}
	}

	binding_group.push(input);

	listen_to_event_and_reset_event(
		input,
		'change',
		() => {
			// @ts-ignore
			var value = input.__value;

			if (is_checkbox) {
				value = get_binding_group_value(binding_group, value, input.checked);
			}

			set(value);
		},
		// TODO better default value handling
		() => set(is_checkbox ? [] : null)
	);

	render_effect(() => {
		var value = get();

		if (is_checkbox) {
			value = value || [];
			// @ts-ignore
			input.checked = value.includes(input.__value);
		} else {
			// @ts-ignore
			input.checked = is(input.__value, value);
		}
	});

	teardown(() => {
		var index = binding_group.indexOf(input);

		if (index !== -1) {
			binding_group.splice(index, 1);
		}
	});

	if (!pending.has(binding_group)) {
		pending.add(binding_group);

		queue_micro_task(() => {
			// necessary to maintain binding group order in all insertion scenarios
			binding_group.sort((a, b) => (a.compareDocumentPosition(b) === 4 ? -1 : 1));
			pending.delete(binding_group);
		});
	}

	queue_micro_task(() => {
	});
}

/**
 * @param {HTMLInputElement} input
 * @param {() => unknown} get
 * @param {(value: unknown) => void} set
 * @returns {void}
 */
function bind_checked(input, get, set = get) {
	listen_to_event_and_reset_event(input, 'change', (is_reset) => {
		var value = is_reset ? input.defaultChecked : input.checked;
		set(value);
	});

	if (
		// If we are hydrating and the value has since changed,
		// then use the update value from the input instead.
		// If defaultChecked is set, then checked == defaultChecked
		untrack(get) == null
	) {
		set(input.checked);
	}

	render_effect(() => {
		var value = get();
		input.checked = Boolean(value);
	});
}

/**
 * @template V
 * @param {Array<HTMLInputElement>} group
 * @param {V} __value
 * @param {boolean} checked
 * @returns {V[]}
 */
function get_binding_group_value(group, __value, checked) {
	/** @type {Set<V>} */
	var value = new Set();

	for (var i = 0; i < group.length; i += 1) {
		if (group[i].checked) {
			// @ts-ignore
			value.add(group[i].__value);
		}
	}

	if (!checked) {
		value.delete(__value);
	}

	return Array.from(value);
}

/**
 * @param {HTMLInputElement} input
 */
function is_numberlike_input(input) {
	var type = input.type;
	return type === 'number' || type === 'range';
}

/**
 * @param {string} value
 */
function to_number(value) {
	return value === '' ? null : +value;
}

/**
 * We create one listener for all elements
 * @see {@link https://groups.google.com/a/chromium.org/g/blink-dev/c/z6ienONUb5A/m/F5-VcUZtBAAJ Explanation}
 */
class ResizeObserverSingleton {
	/** */
	#listeners = new WeakMap();

	/** @type {ResizeObserver | undefined} */
	#observer;

	/** @type {ResizeObserverOptions} */
	#options;

	/** @static */
	static entries = new WeakMap();

	/** @param {ResizeObserverOptions} options */
	constructor(options) {
		this.#options = options;
	}

	/**
	 * @param {Element} element
	 * @param {(entry: ResizeObserverEntry) => any} listener
	 */
	observe(element, listener) {
		var listeners = this.#listeners.get(element) || new Set();
		listeners.add(listener);

		this.#listeners.set(element, listeners);
		this.#getObserver().observe(element, this.#options);

		return () => {
			var listeners = this.#listeners.get(element);
			listeners.delete(listener);

			if (listeners.size === 0) {
				this.#listeners.delete(element);
				/** @type {ResizeObserver} */ (this.#observer).unobserve(element);
			}
		};
	}

	#getObserver() {
		return (
			this.#observer ??
			(this.#observer = new ResizeObserver(
				/** @param {any} entries */ (entries) => {
					for (var entry of entries) {
						ResizeObserverSingleton.entries.set(entry.target, entry);
						for (var listener of this.#listeners.get(entry.target) || []) {
							listener(entry);
						}
					}
				}
			))
		);
	}
}

var resize_observer_border_box = /* @__PURE__ */ new ResizeObserverSingleton({
	box: 'border-box'
});

/**
 * @param {HTMLElement} element
 * @param {'clientWidth' | 'clientHeight' | 'offsetWidth' | 'offsetHeight'} type
 * @param {(size: number) => void} set
 */
function bind_element_size(element, type, set) {
	var unsub = resize_observer_border_box.observe(element, () => set(element[type]));

	effect(() => {
		// The update could contain reads which should be ignored
		untrack(() => set(element[type]));
		return unsub;
	});
}

/** @import { ComponentContext, Effect } from '#client' */

/**
 * @param {any} bound_value
 * @param {Element} element_or_component
 * @returns {boolean}
 */
function is_bound_this(bound_value, element_or_component) {
	return (
		bound_value === element_or_component || bound_value?.[STATE_SYMBOL] === element_or_component
	);
}

/**
 * @param {any} element_or_component
 * @param {(value: unknown, ...parts: unknown[]) => void} update
 * @param {(...parts: unknown[]) => unknown} get_value
 * @param {() => unknown[]} [get_parts] Set if the this binding is used inside an each block,
 * 										returns all the parts of the each block context that are used in the expression
 * @returns {void}
 */
function bind_this(
	element_or_component = mark_as_component(),
	update,
	get_value,
	get_parts
) {
	var component_effect = /** @type {ComponentContext} */ (component_context).r;
	var parent = /** @type {Effect} */ (active_effect);

	effect(() => {
		/** @type {unknown[]} */
		var old_parts;

		/** @type {unknown[]} */
		var parts;

		render_effect(() => {
			old_parts = parts;
			// We only track changes to the parts, not the value itself to avoid unnecessary reruns.
			parts = get_parts?.() || [];

			untrack(() => {
				if (!is_bound_this(get_value(...parts), element_or_component)) {
					update(element_or_component, ...parts);
					// If this is an effect rerun (cause: each block context changes), then nullify the binding at
					// the previous position if it isn't already taken over by a different effect.
					if (old_parts && is_bound_this(get_value(...old_parts), element_or_component)) {
						update(null, ...old_parts);
					}
				}
			});
		});

		return () => {
			// When the bind:this effect is destroyed, we go up the effect parent chain until we find the last parent effect that is destroyed,
			// or the effect containing the component bind:this is in (whichever comes first). That way we can time the nulling of the binding
			// as close to user/developer expectation as possible.
			// TODO Svelte 6: Decide if we want to keep this logic or just always null the binding in the component effect's teardown
			// (which would be simpler, but less intuitive in some cases, and breaks the `ondestroy-before-cleanup` test)
			let p = parent;
			while (p !== component_effect && p.parent !== null && p.parent.f & DESTROYING) {
				p = p.parent;
			}
			const teardown = () => {
				if (parts && is_bound_this(get_value(...parts), element_or_component)) {
					update(null, ...parts);
				}
			};
			const original_teardown = p.teardown;
			p.teardown = () => {
				teardown();
				original_teardown?.();
			};
		};
	});

	return element_or_component;
}

/** @import { ComponentContextLegacy } from '#client' */

/**
 * Legacy-mode only: Call `onMount` callbacks and set up `beforeUpdate`/`afterUpdate` effects
 * @param {boolean} [immutable]
 */
function init(immutable = false) {
	const context = /** @type {ComponentContextLegacy} */ (component_context);

	const callbacks = context.l.u;
	if (!callbacks) return;

	let props = () => deep_read_state(context.s);

	if (immutable) {
		let version = 0;
		let prev = /** @type {Record<string, any>} */ ({});

		// In legacy immutable mode, before/afterUpdate only fire if the object identity of a prop changes
		const d = derived$1(() => {
			let changed = false;
			const props = context.s;
			for (const key in props) {
				if (props[key] !== prev[key]) {
					prev[key] = props[key];
					changed = true;
				}
			}
			if (changed) version++;
			return version;
		});

		props = () => get$1(d);
	}

	// beforeUpdate
	if (callbacks.b.length) {
		user_pre_effect(() => {
			observe_all(context, props);
			run_all(callbacks.b);
		});
	}

	// onMount (must run before afterUpdate)
	user_effect(() => {
		const fns = untrack(() => callbacks.m.map(run));
		return () => {
			for (const fn of fns) {
				if (typeof fn === 'function') {
					fn();
				}
			}
		};
	});

	// afterUpdate
	if (callbacks.a.length) {
		user_effect(() => {
			observe_all(context, props);
			run_all(callbacks.a);
		});
	}
}

/**
 * Invoke the getter of all signals associated with a component
 * so they can be registered to the effect this function is called in.
 * @param {ComponentContextLegacy} context
 * @param {(() => void)} props
 */
function observe_all(context, props) {
	if (context.l.s) {
		for (const signal of context.l.s) get$1(signal);
	}

	props();
}

/**
 * @this {any}
 * @param {Record<string, unknown>} $$props
 * @param {Event} event
 * @returns {void}
 */
function bubble_event($$props, event) {
	var events = /** @type {Record<string, Function[] | Function>} */ ($$props.$$events)?.[
		event.type
	];

	var callbacks = is_array(events) ? events.slice() : events == null ? [] : [events];

	for (var fn of callbacks) {
		// Preserve "this" context
		fn.call(this, event);
	}
}

/** @import { Readable } from './public' */

/**
 * @template T
 * @param {Readable<T> | null | undefined} store
 * @param {(value: T) => void} run
 * @param {(value: T) => void} [invalidate]
 * @returns {() => void}
 */
function subscribe_to_store(store, run, invalidate) {
	if (store == null) {
		// @ts-expect-error
		run(undefined);

		// @ts-expect-error
		if (invalidate) invalidate(undefined);

		return noop;
	}

	// Svelte store takes a private second argument
	// StartStopNotifier could mutate state, and we want to silence the corresponding validation error
	const unsub = untrack(() =>
		store.subscribe(
			run,
			// @ts-expect-error
			invalidate
		)
	);

	// Also support RxJS
	// @ts-expect-error TODO fix this in the types?
	return unsub.unsubscribe ? () => unsub.unsubscribe() : unsub;
}

/** @import { Readable, StartStopNotifier, Subscriber, Unsubscriber, Updater, Writable } from '../public.js' */
/** @import { Stores, StoresValues, SubscribeInvalidateTuple } from '../private.js' */

/**
 * @type {Array<SubscribeInvalidateTuple<any> | any>}
 */
const subscriber_queue = [];

/**
 * Creates a `Readable` store that allows reading by subscription.
 *
 * @template T
 * @param {T} [value] initial value
 * @param {StartStopNotifier<T>} [start]
 * @returns {Readable<T>}
 */
function readable(value, start) {
	return {
		subscribe: writable(value, start).subscribe
	};
}

/**
 * Create a `Writable` store that allows both updating and reading by subscription.
 *
 * @template T
 * @param {T} [value] initial value
 * @param {StartStopNotifier<T>} [start]
 * @returns {Writable<T>}
 */
function writable(value, start = noop) {
	/** @type {Unsubscriber | null} */
	let stop = null;

	/** @type {Set<SubscribeInvalidateTuple<T>>} */
	const subscribers = new Set();

	/**
	 * @param {T} new_value
	 * @returns {void}
	 */
	function set(new_value) {
		if (safe_not_equal(value, new_value)) {
			value = new_value;
			if (stop) {
				// store is ready
				const run_queue = !subscriber_queue.length;
				for (const subscriber of subscribers) {
					subscriber[1]();
					subscriber_queue.push(subscriber, value);
				}
				if (run_queue) {
					for (let i = 0; i < subscriber_queue.length; i += 2) {
						subscriber_queue[i][0](subscriber_queue[i + 1]);
					}
					subscriber_queue.length = 0;
				}
			}
		}
	}

	/**
	 * @param {Updater<T>} fn
	 * @returns {void}
	 */
	function update(fn) {
		set(fn(/** @type {T} */ (value)));
	}

	/**
	 * @param {Subscriber<T>} run
	 * @param {() => void} [invalidate]
	 * @returns {Unsubscriber}
	 */
	function subscribe(run, invalidate = noop) {
		/** @type {SubscribeInvalidateTuple<T>} */
		const subscriber = [run, invalidate];
		subscribers.add(subscriber);
		if (subscribers.size === 1) {
			stop = start(set, update) || noop;
		}
		run(/** @type {T} */ (value));
		return () => {
			subscribers.delete(subscriber);
			if (subscribers.size === 0 && stop) {
				stop();
				stop = null;
			}
		};
	}
	return { set, update, subscribe };
}

/**
 * Derived value store by synchronizing one or more readable stores and
 * applying an aggregation function over its input values.
 *
 * @template {Stores} S
 * @template T
 * @overload
 * @param {S} stores
 * @param {(values: StoresValues<S>, set: (value: T) => void, update: (fn: Updater<T>) => void) => Unsubscriber | void} fn
 * @param {T} [initial_value]
 * @returns {Readable<T>}
 */
/**
 * Derived value store by synchronizing one or more readable stores and
 * applying an aggregation function over its input values.
 *
 * @template {Stores} S
 * @template T
 * @overload
 * @param {S} stores
 * @param {(values: StoresValues<S>) => T} fn
 * @param {T} [initial_value]
 * @returns {Readable<T>}
 */
/**
 * @template {Stores} S
 * @template T
 * @param {S} stores
 * @param {Function} fn
 * @param {T} [initial_value]
 * @returns {Readable<T>}
 */
function derived(stores, fn, initial_value) {
	const single = !Array.isArray(stores);
	/** @type {Array<Readable<any>>} */
	const stores_array = single ? [stores] : stores;
	if (!stores_array.every(Boolean)) {
		throw new Error('derived() expects stores as input, got a falsy value');
	}
	const auto = fn.length < 2;
	return readable(initial_value, (set, update) => {
		let started = false;
		/** @type {T[]} */
		const values = [];
		let pending = 0;
		let cleanup = noop;
		const sync = () => {
			if (pending) {
				return;
			}
			cleanup();
			const result = fn(single ? values[0] : values, set, update);
			if (auto) {
				set(result);
			} else {
				cleanup = typeof result === 'function' ? result : noop;
			}
		};
		const unsubscribers = stores_array.map((store, i) =>
			subscribe_to_store(
				store,
				(value) => {
					values[i] = value;
					pending &= ~(1 << i);
					if (started) {
						sync();
					}
				},
				() => {
					pending |= 1 << i;
				}
			)
		);
		started = true;
		sync();
		return function stop() {
			run_all(unsubscribers);
			cleanup();
			// We need to set this to false because callbacks can still happen despite having unsubscribed:
			// Callbacks might already be placed in the queue which doesn't know it should no longer
			// invoke this derived store.
			started = false;
		};
	});
}

/**
 * Get the current value from a store by subscribing and immediately unsubscribing.
 *
 * @template T
 * @param {Readable<T>} store
 * @returns {T}
 */
function get(store) {
	let value;
	subscribe_to_store(store, (_) => (value = _))();
	// @ts-expect-error
	return value;
}

/** @import { StoreReferencesContainer } from '#client' */
/** @import { Store } from '#shared' */

/**
 * Whether or not the prop currently being read is a store binding, as in
 * `<Child bind:x={$y} />`. If it is, we treat the prop as mutable even in
 * runes mode, and skip `binding_property_non_reactive` validation
 */
let is_store_binding = false;

let IS_UNMOUNTED = Symbol('unmounted');

/**
 * Gets the current value of a store. If the store isn't subscribed to yet, it will create a proxy
 * signal that will be updated when the store is. The store references container is needed to
 * track reassignments to stores and to track the correct component context.
 * @template V
 * @param {Store<V> | null | undefined} store
 * @param {string} store_name
 * @param {StoreReferencesContainer} stores
 * @returns {V}
 */
function store_get(store, store_name, stores) {
	const entry = (stores[store_name] ??= {
		store: null,
		source: mutable_source(undefined),
		unsubscribe: noop
	});

	if (DEV) {
		entry.source.label = store_name;
	}

	// if the component that setup this is already unmounted we don't want to register a subscription
	if (entry.store !== store && !(IS_UNMOUNTED in stores)) {
		entry.unsubscribe();
		entry.store = store ?? null;

		if (store == null) {
			entry.source.v = undefined; // see synchronous callback comment below
			entry.unsubscribe = noop;
		} else {
			var is_synchronous_callback = true;

			entry.unsubscribe = subscribe_to_store(store, (v) => {
				if (is_synchronous_callback) {
					// If the first updates to the store value (possibly multiple of them) are synchronously
					// inside a derived, we will hit the `state_unsafe_mutation` error if we `set` the value
					entry.source.v = v;
				} else {
					set(entry.source, v);
				}
			});

			is_synchronous_callback = false;
		}
	}

	// if the component that setup this stores is already unmounted the source will be out of sync
	// so we just use the `get` for the stores, less performant but it avoids to create a memory leak
	// and it will keep the value consistent
	if (store && IS_UNMOUNTED in stores) {
		return get(store);
	}

	return get$1(entry.source);
}

/**
 * Unsubscribe from a store if it's not the same as the one in the store references container.
 * We need this in addition to `store_get` because someone could unsubscribe from a store but
 * then never subscribe to the new one (if any), causing the subscription to stay open wrongfully.
 * @param {Store<any> | null | undefined} store
 * @param {string} store_name
 * @param {StoreReferencesContainer} stores
 */
function store_unsub(store, store_name, stores) {
	/** @type {StoreReferencesContainer[''] | undefined} */
	let entry = stores[store_name];

	if (entry && entry.store !== store) {
		// Don't reset store yet, so that store_get above can resubscribe to new store if necessary
		entry.unsubscribe();
		entry.unsubscribe = noop;
	}

	return store;
}

/**
 * Sets the new value of a store and returns that value.
 * @template V
 * @param {Store<V>} store
 * @param {V} value
 * @returns {V}
 */
function store_set(store, value) {
	update_with_flag(store, value);
	return value;
}

/**
 * Unsubscribes from all auto-subscribed stores on destroy
 * @returns {[StoreReferencesContainer, ()=>void]}
 */
function setup_stores() {
	/** @type {StoreReferencesContainer} */
	const stores = {};

	function cleanup() {
		teardown(() => {
			for (var store_name in stores) {
				const ref = stores[store_name];
				ref.unsubscribe();
			}
			define_property(stores, IS_UNMOUNTED, {
				enumerable: false,
				value: true
			});
		});
	}

	return [stores, cleanup];
}

/**
 * @param {Store<V>} store
 * @param {V} value
 * @template V
 */
function update_with_flag(store, value) {

	try {
		store.set(value);
	} finally {
	}
}

/**
 * Updates a store with a new value.
 * @param {Store<V>} store  the store to update
 * @param {any} expression  the expression that mutates the store
 * @param {V} new_value  the new store value
 * @template V
 */
function store_mutate(store, expression, new_value) {
	update_with_flag(store, new_value);
	return expression;
}

/**
 * Returns a tuple that indicates whether `fn()` reads a prop that is a store binding.
 * Used to prevent `binding_property_non_reactive` validation false positives and
 * ensure that these props are treated as mutable even in runes mode
 * @template T
 * @param {() => T} fn
 * @returns {[T, boolean]}
 */
function capture_store_binding(fn) {
	var previous_is_store_binding = is_store_binding;

	try {
		is_store_binding = false;
		return [fn(), is_store_binding];
	} finally {
		is_store_binding = previous_is_store_binding;
	}
}

/** @import { Derived, Effect, Source } from './types.js' */

/**
 * The proxy handler for spread props. Handles the incoming array of props
 * that looks like `() => { dynamic: props }, { static: prop }, ..` and wraps
 * them so that the whole thing is passed to the component as the `$$props` argument.
 * @type {ProxyHandler<{ props: Array<Record<string | symbol, unknown> | (() => Record<string | symbol, unknown>)> }>}}
 */
const spread_props_handler = {
	get(target, key) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			if (typeof p === 'object' && p !== null && key in p) return p[key];
		}
	},
	set(target, key, value) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			const desc = get_descriptor(p, key);
			if (desc && desc.set) {
				desc.set(value);
				return true;
			}
		}
		return false;
	},
	getOwnPropertyDescriptor(target, key) {
		let i = target.props.length;
		while (i--) {
			let p = target.props[i];
			if (is_function(p)) p = p();
			if (typeof p === 'object' && p !== null && key in p) {
				const descriptor = get_descriptor(p, key);
				if (descriptor && !descriptor.configurable) {
					// Prevent a "Non-configurability Report Error": The target is an array, it does
					// not actually contain this property. If it is now described as non-configurable,
					// the proxy throws a validation error. Setting it to true avoids that.
					descriptor.configurable = true;
				}
				return descriptor;
			}
		}
	},
	has(target, key) {
		// To prevent a false positive `is_entry_props` in the `prop` function
		if (key === STATE_SYMBOL || key === LEGACY_PROPS) return false;

		for (let p of target.props) {
			if (is_function(p)) p = p();
			if (p != null && key in p) return true;
		}

		return false;
	},
	ownKeys(target) {
		/** @type {Array<string | symbol>} */
		const keys = [];

		for (let p of target.props) {
			if (is_function(p)) p = p();
			if (!p) continue;

			for (const key in p) {
				if (!keys.includes(key)) keys.push(key);
			}

			for (const key of Object.getOwnPropertySymbols(p)) {
				if (!keys.includes(key)) keys.push(key);
			}
		}

		return keys;
	}
};

/**
 * @param {Array<Record<string, unknown> | (() => Record<string, unknown>)>} props
 * @returns {any}
 */
function spread_props(...props) {
	return new Proxy({ props }, spread_props_handler);
}

/**
 * This function is responsible for synchronizing a possibly bound prop with the inner component state.
 * It is used whenever the compiler sees that the component writes to the prop, or when it has a default prop_value.
 * @template V
 * @param {Record<string, unknown>} props
 * @param {string} key
 * @param {number} flags
 * @param {V | (() => V)} [fallback]
 * @returns {(() => V | ((arg: V) => V) | ((arg: V, mutation: boolean) => V))}
 */
function prop(props, key, flags, fallback) {
	var runes = !legacy_mode_flag || (flags & PROPS_IS_RUNES) !== 0;
	var bindable = (flags & PROPS_IS_BINDABLE) !== 0;
	var lazy = (flags & PROPS_IS_LAZY_INITIAL) !== 0;

	var fallback_value = /** @type {V} */ (fallback);
	var fallback_dirty = true;
	var fallback_signal = /** @type {Derived<V> | undefined} */ (undefined);

	var get_fallback = () => {
		if (lazy && runes) {
			fallback_signal ??= derived$1(/** @type {() => V} */ (fallback));
			return get$1(fallback_signal);
		}

		if (fallback_dirty) {
			fallback_dirty = false;

			fallback_value = lazy
				? untrack(/** @type {() => V} */ (fallback))
				: /** @type {V} */ (fallback);
		}

		return fallback_value;
	};

	/** @type {((v: V) => void) | undefined} */
	let setter;

	if (bindable) {
		// Can be the case when someone does `mount(Component, props)` with `let props = $state({...})`
		// or `createClassComponent(Component, props)`
		var is_entry_props = STATE_SYMBOL in props || LEGACY_PROPS in props;

		setter =
			get_descriptor(props, key)?.set ??
			(is_entry_props && key in props ? (v) => (props[key] = v) : undefined);
	}

	/** @type {V} */
	var initial_value;
	var is_store_sub = false;

	if (bindable) {
		[initial_value, is_store_sub] = capture_store_binding(() => /** @type {V} */ (props[key]));
	} else {
		initial_value = /** @type {V} */ (props[key]);
	}

	if (initial_value === undefined && fallback !== undefined) {
		initial_value = get_fallback();

		if (setter) {
			if (runes) props_invalid_value(key);
			setter(initial_value);
		}
	}

	/** @type {() => V} */
	var getter;

	if (runes) {
		getter = () => {
			var value = /** @type {V} */ (props[key]);
			if (value === undefined) return get_fallback();
			fallback_dirty = true;
			return value;
		};
	} else {
		getter = () => {
			var value = /** @type {V} */ (props[key]);

			if (value !== undefined) {
				// in legacy mode, we don't revert to the fallback value
				// if the prop goes from defined to undefined. The easiest
				// way to model this is to make the fallback undefined
				// as soon as the prop has a value
				fallback_value = /** @type {V} */ (undefined);
			}

			return value === undefined ? fallback_value : value;
		};
	}

	// prop is never written to — we only need a getter
	if (runes && (flags & PROPS_IS_UPDATED) === 0) {
		return getter;
	}

	// prop is written to, but the parent component had `bind:foo` which
	// means we can just call `$$props.foo = value` directly
	if (setter) {
		var legacy_parent = props.$$legacy;
		return /** @type {() => V} */ (
			function (/** @type {V} */ value, /** @type {boolean} */ mutation) {
				if (arguments.length > 0) {
					// We don't want to notify if the value was mutated and the parent is in runes mode.
					// In that case the state proxy (if it exists) should take care of the notification.
					// If the parent is not in runes mode, we need to notify on mutation, too, that the prop
					// has changed because the parent will not be able to detect the change otherwise.
					if (!runes || !mutation || legacy_parent || is_store_sub) {
						/** @type {Function} */ (setter)(mutation ? getter() : value);
					}

					return value;
				}

				return getter();
			}
		);
	}

	// Either prop is written to, but there's no binding, which means we
	// create a derived that we can write to locally.
	// Or we are in legacy mode where we always create a derived to replicate that
	// Svelte 4 did not trigger updates when a primitive value was updated to the same value.
	var overridden = false;

	var d = ((flags & PROPS_IS_IMMUTABLE) !== 0 ? derived$1 : derived_safe_equal)(() => {
		overridden = false;
		return getter();
	});

	if (DEV) {
		d.label = key;
	}

	// Capture the initial value if it's bindable
	if (bindable) get$1(d);

	var parent_effect = /** @type {Effect} */ (active_effect);

	return /** @type {() => V} */ (
		function (/** @type {any} */ value, /** @type {boolean} */ mutation) {
			if (arguments.length > 0) {
				const new_value = mutation ? get$1(d) : runes && bindable ? proxy(value) : value;

				set(d, new_value);
				overridden = true;

				if (fallback_value !== undefined) {
					fallback_value = new_value;
				}

				return value;
			}

			// special case — avoid recalculating the derived if we're in a
			// teardown function and the prop was overridden locally, or the
			// component was already destroyed (people could access props in a timeout)
			if ((is_destroying_effect && overridden) || (parent_effect.f & DESTROYED) !== 0) {
				return d.v;
			}

			return get$1(d);
		}
	);
}

/** @import { ComponentContext, ComponentContextLegacy } from '#client' */
/** @import { EventDispatcher } from './index.js' */
/** @import { NotFunction } from './internal/types.js' */

if (DEV) {
	/**
	 * @param {string} rune
	 */
	function throw_rune_error(rune) {
		if (!(rune in globalThis)) {
			// TODO if people start adjusting the "this can contain runes" config through v-p-s more, adjust this message
			/** @type {any} */
			let value; // let's hope no one modifies this global, but belts and braces
			Object.defineProperty(globalThis, rune, {
				configurable: true,
				// eslint-disable-next-line getter-return
				get: () => {
					if (value !== undefined) {
						return value;
					}

					rune_outside_svelte(rune);
				},
				set: (v) => {
					value = v;
				}
			});
		}
	}

	throw_rune_error('$state');
	throw_rune_error('$effect');
	throw_rune_error('$derived');
	throw_rune_error('$inspect');
	throw_rune_error('$props');
	throw_rune_error('$bindable');
}

/**
 * `onMount`, like [`$effect`](https://svelte.dev/docs/svelte/$effect), schedules a function to run as soon as the component has been mounted to the DOM.
 * Unlike `$effect`, the provided function only runs once.
 *
 * It must be called during the component's initialisation (but doesn't need to live _inside_ the component;
 * it can be called from an external module). If a function is returned _synchronously_ from `onMount`,
 * it will be called when the component is unmounted.
 *
 * `onMount` functions do not run during [server-side rendering](https://svelte.dev/docs/svelte/svelte-server#render).
 *
 * @template T
 * @param {() => NotFunction<T> | Promise<NotFunction<T>> | (() => any)} fn
 * @returns {void}
 */
function onMount(fn) {
	if (component_context === null) {
		lifecycle_outside_component('onMount');
	}

	if (legacy_mode_flag && component_context.l !== null) {
		init_update_callbacks(component_context).m.push(fn);
	} else {
		user_effect(() => {
			const cleanup = untrack(fn);
			if (typeof cleanup === 'function') return /** @type {() => void} */ (cleanup);
		});
	}
}

/**
 * Schedules a callback to run immediately before the component is unmounted.
 *
 * Out of `onMount`, `beforeUpdate`, `afterUpdate` and `onDestroy`, this is the
 * only one that runs inside a server-side component.
 *
 * @param {() => any} fn
 * @returns {void}
 */
function onDestroy(fn) {
	if (component_context === null) {
		lifecycle_outside_component('onDestroy');
	}

	onMount(() => () => untrack(fn));
}

/**
 * @template [T=any]
 * @param {string} type
 * @param {T} [detail]
 * @param {any}params_0
 * @returns {CustomEvent<T>}
 */
function create_custom_event(type, detail, { bubbles = false, cancelable = false } = {}) {
	return new CustomEvent(type, { detail, bubbles, cancelable });
}

/**
 * Creates an event dispatcher that can be used to dispatch [component events](https://svelte.dev/docs/svelte/legacy-on#Component-events).
 * Event dispatchers are functions that can take two arguments: `name` and `detail`.
 *
 * Component events created with `createEventDispatcher` create a
 * [CustomEvent](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent).
 * These events do not [bubble](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events#Event_bubbling_and_capture).
 * The `detail` argument corresponds to the [CustomEvent.detail](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent/detail)
 * property and can contain any type of data.
 *
 * The event dispatcher can be typed to narrow the allowed event names and the type of the `detail` argument:
 * ```ts
 * const dispatch = createEventDispatcher<{
 *  loaded: null; // does not take a detail argument
 *  change: string; // takes a detail argument of type string, which is required
 *  optional: number | null; // takes an optional detail argument of type number
 * }>();
 * ```
 *
 * @deprecated Use callback props and/or the `$host()` rune instead — see [migration guide](https://svelte.dev/docs/svelte/v5-migration-guide#Event-changes-Component-events)
 * @template {Record<string, any>} [EventMap = any]
 * @returns {EventDispatcher<EventMap>}
 */
function createEventDispatcher() {
	const active_component_context = component_context;
	if (active_component_context === null) {
		lifecycle_outside_component('createEventDispatcher');
	}

	/**
	 * @param [detail]
	 * @param [options]
	 */
	return (type, detail, options) => {
		const events = /** @type {Record<string, Function | Function[]>} */ (
			active_component_context.s.$$events
		)?.[/** @type {string} */ (type)];

		if (events) {
			const callbacks = is_array(events) ? events.slice() : [events];
			// TODO are there situations where events could be dispatched
			// in a server (non-DOM) environment?
			const event = create_custom_event(/** @type {string} */ (type), detail, options);
			for (const fn of callbacks) {
				fn.call(active_component_context.x, event);
			}
			return !event.defaultPrevented;
		}

		return true;
	};
}

/**
 * Schedules a callback to run immediately after the component has been updated.
 *
 * The first time the callback runs will be after the initial `onMount`.
 *
 * In runes mode use `$effect` instead.
 *
 * @deprecated Use [`$effect`](https://svelte.dev/docs/svelte/$effect) instead
 * @param {() => void} fn
 * @returns {void}
 */
function afterUpdate(fn) {
	if (component_context === null) {
		lifecycle_outside_component('afterUpdate');
	}

	if (component_context.l === null) {
		lifecycle_legacy_only('afterUpdate');
	}

	init_update_callbacks(component_context).a.push(fn);
}

/**
 * Legacy-mode: Init callbacks object for onMount/beforeUpdate/afterUpdate
 * @param {ComponentContext} context
 */
function init_update_callbacks(context) {
	var l = /** @type {ComponentContextLegacy} */ (context).l;
	return (l.u ??= { a: [], b: [], m: [] });
}

init_operations();

// generated during release, do not modify

const PUBLIC_VERSION = '5';

if (typeof window !== 'undefined') {
	// @ts-expect-error
	((globalThis.__svelte ??= {}).v ??= new Set()).add(PUBLIC_VERSION);
}

/**
 * Does the current object have different keys or values compared to the previous version?
 *
 * @param {object} previous
 * @param {object} current
 *
 * @returns {boolean}
 */
function objectsDiffer( [previous, current] ) {
	if ( !previous || !current ) {
		return false;
	}

	// Any difference in keys?
	const prevKeys = Object.keys( previous );
	const currKeys = Object.keys( current );

	if ( prevKeys.length !== currKeys.length ) {
		return true;
	}

	// Symmetrical diff to find extra keys in either object.
	if (
		prevKeys.filter( x => !currKeys.includes( x ) )
			.concat(
				currKeys.filter( x => !prevKeys.includes( x ) )
			)
			.length > 0
	) {
		return true;
	}

	// Any difference in values?
	for ( const key in previous ) {
		if ( JSON.stringify( current[ key ] ) !== JSON.stringify( previous[ key ] ) ) {
			return true;
		}
	}

	return false;
}

// Initial config store.
const config = writable( {} );

// Whether settings are locked due to background activity such as upgrade.
const settingsLocked = writable( false );

// Convenience readable store of server's settings, derived from config.
const current_settings = derived( config, $config => $config.settings );

// Convenience readable store of defined settings keys, derived from config.
const defined_settings = derived( config, $config => $config.defined_settings );

// Convenience readable store of translated strings, derived from config.
const strings = derived( config, $config => $config.strings );

// Convenience readable store for nonce, derived from config.
const nonce = derived( config, $config => $config.nonce );

// Convenience readable store of urls, derived from config.
const urls = derived( config, $config => $config.urls );

// Convenience readable store of docs, derived from config.
const docs = derived( config, $config => $config.docs );

// Convenience readable store of api endpoints, derived from config.
const endpoints = derived( config, $config => $config.endpoints );

// Convenience readable store of diagnostics, derived from config.
const diagnostics = derived( config, $config => $config.diagnostics );

// Convenience readable store of counts, derived from config.
const counts = derived( config, $config => $config.counts );

// Convenience readable store of summary counts, derived from config.
const summaryCounts = derived( config, $config => $config.summary_counts );

// Convenience readable store of offload remaining upsell, derived from config.
const offloadRemainingUpsell = derived( config, $config => $config.offload_remaining_upsell );

// Convenience readable store of upgrades, derived from config.
derived( config, $config => $config.upgrades );

// Convenience readable store of whether plugin is set up, derived from config.
const is_plugin_setup = derived( config, $config => $config.is_plugin_setup );

// Convenience readable store of whether plugin is set up, including with credentials, derived from config.
const is_plugin_setup_with_credentials = derived( config, $config => $config.is_plugin_setup_with_credentials );

// Convenience readable store of whether storage provider needs access credentials, derived from config.
const needs_access_keys = derived( config, $config => $config.needs_access_keys );

// Convenience readable store of whether bucket is writable, derived from config.
derived( config, $config => $config.bucket_writable );

// Convenience readable store of settings validation results, derived from config.
const settings_validation = derived( config, $config => $config.settings_validation );

// Store of inline errors and warnings to be shown next to settings.
// Format is a map using settings key for keys, values are an array of objects that can be used to instantiate a notification.
const settings_notifications = writable( new Map() );

// Store of validation errors for settings.
// Format is a map using settings key for keys, values are strings containing validation error.
const validationErrors = writable( new Map() );

// Whether settings validations are being run.
const revalidatingSettings = writable( false );

// Does the app need a page refresh to resolve conflicts?
const needs_refresh = writable( false );

// Various stores may call the API, and the api object uses some stores.
// To avoid cyclic dependencies, we therefore co-locate the api object with the stores.
// We also need to add its functions much later so that JSHint does not complain about using the stores too early.
const api = {};

/**
 * Creates store of settings.
 *
 * @return {Object}
 */
function createSettings() {
	const { subscribe, set, update } = writable( [] );

	return {
		subscribe,
		set,
		async save() {
			const json = await api.put( "settings", get( this ) );

			if ( json.hasOwnProperty( "saved" ) && true === json.saved ) {
				// Sync settings with what the server has.
				this.updateSettings( json );

				return json;
			}

			return { "saved": false };
		},
		reset() {
			set( { ...get( current_settings ) } );
		},
		async fetch() {
			const json = await api.get( "settings", {} );
			this.updateSettings( json );
		},
		updateSettings( json ) {
			if (
				json.hasOwnProperty( "defined_settings" ) &&
				json.hasOwnProperty( "settings" ) &&
				json.hasOwnProperty( "storage_providers" ) &&
				json.hasOwnProperty( "delivery_providers" ) &&
				json.hasOwnProperty( "is_plugin_setup" ) &&
				json.hasOwnProperty( "is_plugin_setup_with_credentials" ) &&
				json.hasOwnProperty( "needs_access_keys" ) &&
				json.hasOwnProperty( "bucket_writable" ) &&
				json.hasOwnProperty( "urls" )
			) {
				// Update our understanding of what the server's settings are.
				config.update( $config => {
					return {
						...$config,
						defined_settings: json.defined_settings,
						settings: json.settings,
						storage_providers: json.storage_providers,
						delivery_providers: json.delivery_providers,
						is_plugin_setup: json.is_plugin_setup,
						is_plugin_setup_with_credentials: json.is_plugin_setup_with_credentials,
						needs_access_keys: json.needs_access_keys,
						bucket_writable: json.bucket_writable,
						urls: json.urls
					};
				} );
				// Update our local working copy of the settings.
				update( $settings => {
					return { ...json.settings };
				} );
			}
		}
	};
}

const settings = createSettings();

// Have the settings been changed from current server side settings?
const settings_changed = derived( [settings, current_settings], objectsDiffer );

// Convenience readable store of default storage provider, derived from config.
const defaultStorageProvider = derived( config, $config => $config.default_storage_provider );

// Convenience readable store of available storage providers.
const storage_providers = derived( [config, urls], ( [$config, $urls] ) => {
	for ( const key in $config.storage_providers ) {
		$config.storage_providers[ key ].icon = $urls.assets + "img/icon/provider/storage/" + $config.storage_providers[ key ].provider_key_name + ".svg";
		$config.storage_providers[ key ].link_icon = $urls.assets + "img/icon/provider/storage/" + $config.storage_providers[ key ].provider_key_name + "-link.svg";
		$config.storage_providers[ key ].round_icon = $urls.assets + "img/icon/provider/storage/" + $config.storage_providers[ key ].provider_key_name + "-round.svg";
	}

	return $config.storage_providers;
} );

// Convenience readable store of storage provider's details.
const storage_provider = derived( [settings, storage_providers], ( [$settings, $storage_providers] ) => {
	if ( $settings.hasOwnProperty( "provider" ) && $storage_providers.hasOwnProperty( $settings.provider ) ) {
		return $storage_providers[ $settings.provider ];
	} else {
		return [];
	}
} );

// Convenience readable store of default delivery provider, derived from config.
derived( config, $config => $config.default_delivery_provider );

// Convenience readable store of available delivery providers.
const delivery_providers = derived( [config, urls, storage_provider], ( [$config, $urls, $storage_provider] ) => {
	for ( const key in $config.delivery_providers ) {
		if ( "storage" === key ) {
			$config.delivery_providers[ key ].icon = $storage_provider.icon;
			$config.delivery_providers[ key ].round_icon = $storage_provider.round_icon;
			$config.delivery_providers[ key ].provider_service_quick_start_url = $storage_provider.provider_service_quick_start_url;
		} else {
			$config.delivery_providers[ key ].icon = $urls.assets + "img/icon/provider/delivery/" + $config.delivery_providers[ key ].provider_key_name + ".svg";
			$config.delivery_providers[ key ].round_icon = $urls.assets + "img/icon/provider/delivery/" + $config.delivery_providers[ key ].provider_key_name + "-round.svg";
		}
	}

	return $config.delivery_providers;
} );

// Convenience readable store of delivery provider's details.
const delivery_provider = derived( [settings, delivery_providers, urls], ( [$settings, $delivery_providers, $urls] ) => {
	if ( $settings.hasOwnProperty( "delivery-provider" ) && $delivery_providers.hasOwnProperty( $settings[ "delivery-provider" ] ) ) {
		return $delivery_providers[ $settings[ "delivery-provider" ] ];
	} else {
		return [];
	}
} );

// Full name for current region.
const region_name = derived( [settings, storage_provider, strings], ( [$settings, $storage_provider, $strings] ) => {
	if ( $settings.region && $storage_provider.regions && $storage_provider.regions.hasOwnProperty( $settings.region ) ) {
		return $storage_provider.regions[ $settings.region ];
	} else if ( $settings.region && $storage_provider.regions ) {
		// Region set but not available in list of regions.
		return $strings.unknown;
	} else if ( $storage_provider.default_region && $storage_provider.regions && $storage_provider.regions.hasOwnProperty( $storage_provider.default_region ) ) {
		// Region not set but default available.
		return $storage_provider.regions[ $storage_provider.default_region ];
	} else {
		// Possibly no default region or regions available.
		return $strings.unknown;
	}
} );

// Convenience readable store of whether Block All Public Access is enabled.
derived( [settings, storage_provider], ( [$settings, $storage_provider] ) => {
	return $storage_provider.block_public_access_supported && $settings.hasOwnProperty( "block-public-access" ) && $settings[ "block-public-access" ];
} );

// Convenience readable store of whether Object Ownership is enforced.
derived( [settings, storage_provider], ( [$settings, $storage_provider] ) => {
	return $storage_provider.object_ownership_supported && $settings.hasOwnProperty( "object-ownership-enforced" ) && $settings[ "object-ownership-enforced" ];
} );

/**
 * Creates a store of notifications.
 *
 * Example object in the array:
 * {
 * 	id: "error-message",
 * 	type: "error", // error | warning | success | primary (default)
 * 	dismissible: true,
 * 	flash: true, // Optional, means notification is context specific and will not persist on server, defaults to true.
 * 	inline: false, // Optional, unlikely to be true, included here for completeness.
 * 	only_show_on_tab: "media-library", // Optional, blank/missing means on all tabs.
 * 	heading: "Global Error: Something has gone terribly pear shaped.", // Optional.
 * 	message: "We're so sorry, but unfortunately we're going to have to delete the year 2020.", // Optional.
 * 	icon: "notification-error.svg", // Optional icon file name to be shown in front of heading.
 * 	plainHeading: false, // Optional boolean as to whether a <p> tag should be used instead of <h3> for heading content.
 * 	extra: "", // Optional extra content to be shown in paragraph below message.
 * 	links: [], // Optional list of links to be shown at bottom of notice.
 * },
 *
 * @return {Object}
 */
function createNotifications() {
	const { subscribe, set, update } = writable( [] );

	return {
		set,
		subscribe,
		add( notification ) {
			// There's a slight difference between our notification's formatting and what WP uses.
			if ( notification.hasOwnProperty( "type" ) && notification.type === "updated" ) {
				notification.type = "success";
			}
			if ( notification.hasOwnProperty( "type" ) && notification.type === "notice-warning" ) {
				notification.type = "warning";
			}
			if ( notification.hasOwnProperty( "type" ) && notification.type === "notice-info" ) {
				notification.type = "info";
			}
			if (
				notification.hasOwnProperty( "message" ) &&
				(!notification.hasOwnProperty( "heading" ) || notification.heading.trim().length === 0)
			) {
				notification.heading = notification.message;
				notification.plainHeading = true;
				delete notification.message;
			}
			if ( !notification.hasOwnProperty( "flash" ) ) {
				notification.flash = true;
			}

			// We need some sort of id for indexing and to ensure rendering is efficient.
			if ( !notification.hasOwnProperty( "id" ) ) {
				// Notifications are useless without at least a heading or message, so we can be sure at least one exists.
				const idHeading = notification.hasOwnProperty( "heading" ) ? notification.heading.trim() : "dynamic-heading";
				const idMessage = notification.hasOwnProperty( "message" ) ? notification.message.trim() : "dynamic-message";

				notification.id = btoa( idHeading + idMessage );
			}

			// So that rendering is efficient, but updates displayed notifications that re-use keys,
			// we create a render_key based on id and created_at as created_at is churned on re-use.
			const createdAt = notification.hasOwnProperty( "created_at" ) ? notification.created_at : 0;
			notification.render_key = notification.id + "-" + createdAt;

			update( $notifications => {
				// Maybe update a notification if id already exists.
				let index = -1;
				if ( notification.hasOwnProperty( "id" ) ) {
					index = $notifications.findIndex( _notification => _notification.id === notification.id );
				}

				if ( index >= 0 ) {
					// If the id exists but has been dismissed, add the replacement notification to the end of the array
					// if given notification is newer, otherwise skip it entirely.
					if ( $notifications[ index ].hasOwnProperty( "dismissed" ) ) {
						if ( $notifications[ index ].dismissed < notification.created_at ) {
							$notifications.push( notification );
							$notifications.splice( index, 1 );
						}
					} else {
						// Update existing.
						$notifications.splice( index, 1, notification );
					}
				} else {
					// Add new.
					$notifications.push( notification );
				}

				return $notifications.sort( this.sortCompare );
			} );
		},
		sortCompare( a, b ) {
			// Sort by created_at in case an existing notification was updated.
			if ( a.created_at < b.created_at ) {
				return -1;
			}

			if ( a.created_at > b.created_at ) {
				return 1;
			}

			return 0;
		},
		async dismiss( id ) {
			update( $notifications => {
				const index = $notifications.findIndex( notification => notification.id === id );

				// If the notification still exists, set a "dismissed" tombstone with the created_at value.
				// The cleanup will delete any notifications that have been dismissed and no longer exist
				// in the list of notifications retrieved from the server.
				// The created_at value ensures that if a notification is retrieved from the server that
				// has the same id but later created_at, then it can be added, otherwise it is skipped.
				if ( index >= 0 ) {
					if ( $notifications[ index ].hasOwnProperty( "created_at" ) ) {
						$notifications[ index ].dismissed = $notifications[ index ].created_at;
					} else {
						// Notification likely did not come from server, maybe a local "flash" notification.
						$notifications.splice( index, 1 );
					}
				}

				return $notifications;
			} );

			// Tell server to dismiss notification, still ok to try if flash notification, makes sure it is definitely removed.
			await api.delete( "notifications", { id: id, all_tabs: true } );
		},
		/**
		 * Delete removes a notification from the UI without telling the server.
		 */
		delete( id ) {
			update( $notifications => {
				const index = $notifications.findIndex( notification => notification.id === id );

				if ( index >= 0 ) {
					$notifications.splice( index, 1 );
				}

				return $notifications;
			} );
		},
		cleanup( latest ) {
			update( $notifications => {
				for ( const [index, notification] of $notifications.entries() ) {
					// Only clean up dismissed or server created notices that no longer exist.
					if ( notification.hasOwnProperty( "dismissed" ) || notification.hasOwnProperty( "created_at" ) ) {
						const latestIndex = latest.findIndex( _notification => _notification.id === notification.id );

						// If server doesn't know about the notification anymore, remove it.
						if ( latestIndex < 0 ) {
							$notifications.splice( index, 1 );
						}
					}
				}

				return $notifications;
			} );
		}
	};
}

const notifications = createNotifications();

// Controller for periodic fetch of state info.
let stateFetchInterval;
let stateFetchIntervalStarted = false;
let stateFetchIntervalPaused = false;

// Store of functions to call before an update of state processes the result into config.
const preStateUpdateCallbacks = writable( [] );

// Store of functions to call after an update of state processes the result into config.
const postStateUpdateCallbacks = writable( [] );

/**
 * Store of functions to call when state info is updated, and actual API access methods.
 *
 * Functions are called after the returned state info has been used to update the config store.
 * Therefore, functions should only be added to the store if extra processing is required.
 * The functions should be asynchronous as they are part of the reactive chain and called with await.
 *
 * @return {Object}
 */
function createAppState() {
	const { subscribe, set, update } = writable( [] );

	return {
		subscribe,
		set,
		update,
		async fetch() {
			const json = await api.get( "state", {} );

			// Abort controller is still a bit hit or miss, so we'll go old skool.
			if ( stateFetchIntervalStarted && !stateFetchIntervalPaused ) {
				this.updateState( json );
			}
		},
		updateState( json ) {
			for ( const callable of get( preStateUpdateCallbacks ) ) {
				callable( json );
			}

			const dirty = get( settings_changed );
			const previous_settings = { ...get( current_settings ) }; // cloned

			config.update( $config => {
				return { ...$config, ...json };
			} );

			// If the settings weren't changed before, they shouldn't be now.
			if ( !dirty && get( settings_changed ) ) {
				settings.reset();
			}

			// If settings are in middle of being changed when changes come in
			// from server, reset to server version.
			if ( dirty && objectsDiffer( [previous_settings, get( current_settings )] ) ) {
				needs_refresh.update( $needs_refresh => true );
				settings.reset();
			}

			for ( const callable of get( postStateUpdateCallbacks ) ) {
				callable( json );
			}
		},
		async startPeriodicFetch() {
			stateFetchIntervalStarted = true;
			stateFetchIntervalPaused = false;

			await this.fetch();

			stateFetchInterval = setInterval( async () => {
				await this.fetch();
			}, 5000 );
		},
		stopPeriodicFetch() {
			stateFetchIntervalStarted = false;
			stateFetchIntervalPaused = false;

			clearInterval( stateFetchInterval );
		},
		pausePeriodicFetch() {
			if ( stateFetchIntervalStarted ) {
				stateFetchIntervalPaused = true;
				clearInterval( stateFetchInterval );
			}
		},
		async resumePeriodicFetch() {
			stateFetchIntervalPaused = false;

			if ( stateFetchIntervalStarted ) {
				await this.startPeriodicFetch();
			}
		}
	};
}

const appState = createAppState();

// API functions added here to avoid JSHint errors.
api.headers = () => {
	return {
		"Accept": "application/json",
		"Content-Type": "application/json",
		"X-WP-Nonce": get( nonce )
	};
};

api.url = ( endpoint ) => {
	return get( urls ).api + get( endpoints )[ endpoint ];
};

api.get = async ( endpoint, params ) => {
	let url = new URL( api.url( endpoint ) );

	const searchParams = new URLSearchParams( params );

	searchParams.forEach( function( value, name ) {
		url.searchParams.set( name, value );
	} );

	const response = await fetch( url.toString(), {
		method: "GET",
		headers: api.headers()
	} );
	return response.json().then( json => {
		json = api.check_response( json );
		return json;
	} );
};

api.post = async ( endpoint, body ) => {
	const response = await fetch( api.url( endpoint ), {
		method: "POST",
		headers: api.headers(),
		body: JSON.stringify( body )
	} );
	return response.json().then( json => {
		json = api.check_response( json );
		return json;
	} );
};

api.put = async ( endpoint, body ) => {
	const response = await fetch( api.url( endpoint ), {
		method: "PUT",
		headers: api.headers(),
		body: JSON.stringify( body )
	} );
	return response.json().then( json => {
		json = api.check_response( json );
		return json;
	} );
};

api.delete = async ( endpoint, body ) => {
	const response = await fetch( api.url( endpoint ), {
		method: "DELETE",
		headers: api.headers(),
		body: JSON.stringify( body )
	} );
	return response.json().then( json => {
		json = api.check_response( json );
		return json;
	} );
};

api.check_errors = ( json ) => {
	if ( json.code && json.message ) {
		notifications.add( {
			id: json.code,
			type: "error",
			dismissible: true,
			heading: get( strings ).api_error_notice_heading,
			message: json.message
		} );

		// Just in case resultant json is expanded into a store.
		delete json.code;
		delete json.message;
	}

	return json;
};

api.check_notifications = ( json ) => {
	const _notifications = json.hasOwnProperty( "notifications" ) ? json.notifications : [];
	if ( _notifications ) {
		for ( const notification of _notifications ) {
			notifications.add( notification );
		}
	}
	notifications.cleanup( _notifications );

	// Just in case resultant json is expanded into a store.
	delete json.notifications;

	return json;
};

api.check_response = ( json ) => {
	json = api.check_notifications( json );
	json = api.check_errors( json );

	return json;
};

enable_legacy_mode_flag();

function parse(str, loose) {
	if (str instanceof RegExp) return { keys:false, pattern:str };
	var c, o, tmp, ext, keys=[], pattern='', arr = str.split('/');
	arr[0] || arr.shift();

	while (tmp = arr.shift()) {
		c = tmp[0];
		if (c === '*') {
			keys.push('wild');
			pattern += '/(.*)';
		} else if (c === ':') {
			o = tmp.indexOf('?', 1);
			ext = tmp.indexOf('.', 1);
			keys.push( tmp.substring(1, !!~o ? o : !!~ext ? ext : tmp.length) );
			pattern += !!~o && !~ext ? '(?:/([^/]+?))?' : '/([^/]+?)';
			if (!!~ext) pattern += (!!~o ? '?' : '') + '\\' + tmp.substring(ext);
		} else {
			pattern += '/' + tmp;
		}
	}

	return {
		keys: keys,
		pattern: new RegExp('^' + pattern + (loose ? '(?=$|\/)' : '\/?$'), 'i')
	};
}

Router[FILENAME] = 'node_modules/svelte-spa-router/Router.svelte';

function getLocation() {
	const hashPosition = window.location.href.indexOf('#/');
	let location = hashPosition > -1 ? window.location.href.substr(hashPosition + 1) : '/';

	// Check if there's a querystring
	const qsPosition = location.indexOf('?');

	let querystring = '';

	if (qsPosition > -1) {
		querystring = location.substr(qsPosition + 1);
		location = location.substr(0, qsPosition);
	}

	return { location, querystring };
}

/**
 * Readable store that returns the current full location (incl. querystring)
 */
const loc = readable(
	null,
	// eslint-disable-next-line prefer-arrow-callback
	function start(set) {
		set(getLocation());

		const update = () => {
			set(getLocation());
		};

		window.addEventListener('hashchange', update, false);

		return function stop() {
			window.removeEventListener('hashchange', update, false);
		};
	}
);

/**
 * Readable store that returns the current location
 */
const location$1 = derived(loc, (_loc) => _loc.location);

/**
 * Readable store that returns the current querystring
 */
derived(loc, (_loc) => _loc.querystring);

/**
 * Store that returns the currently-matched params.
 * Despite this being writable, consumers should not change the value of the store.
 * It is exported as a readable store only (in the typings file)
 */
const params = writable(undefined);

/**
 * Navigates to a new page programmatically.
 *
 * @param {string} location - Path to navigate to (must start with `/` or '#/')
 * @return {Promise<void>} Promise that resolves after the page navigation has completed
 */
async function push(location) {
	if (!location || location.length < 1 || equals(location.charAt(0), '/', false) && strict_equals(location.indexOf('#/'), 0, false)) {
		throw Error('Invalid parameter location');
	}

	// Execute this code when the current call stack is complete
	(await track_reactivity_loss(tick()))();

	// Note: this will include scroll state in history even when restoreScrollState is false
	history.replaceState(
		{
			...history.state,
			__svelte_spa_router_scrollX: window.scrollX,
			__svelte_spa_router_scrollY: window.scrollY
		},
		undefined
	);

	window.location.hash = (equals(location.charAt(0), '#') ? '' : '#') + location;
}

/**
 * Dictionary with options for the link action.
 * @typedef {Object} LinkActionOpts
 * @property {string} href - A string to use in place of the link's href attribute. Using this allows for updating link's targets reactively.
 * @property {boolean} disabled - If true, link is disabled
 */
/**
 * Svelte Action that enables a link element (`<a>`) to use our history management.
 *
 * For example:
 *
 * ````html
 * <a href="/books" use:link>View books</a>
 * ````
 *
 * @param {HTMLElement} node - The target node (automatically set by Svelte). Must be an anchor tag (`<a>`) with a href attribute starting in `/`
 * @param {string|LinkActionOpts} opts - Options object. For legacy reasons, we support a string too which will be the value for opts.href
 */
function link(node, opts) {
	opts = linkOpts(opts);

	// Only apply to <a> tags
	if (!node || !node.tagName || equals(node.tagName.toLowerCase(), 'a', false)) {
		throw Error('Action "link" can only be used with <a> tags');
	}

	updateLink(node, opts);

	return {
		update(updated) {
			updated = linkOpts(updated);
			updateLink(node, updated);
		}
	};
}

/**
 * Tries to restore the scroll state from the given history state.
 *
 * @param {{__svelte_spa_router_scrollX: number, __svelte_spa_router_scrollY: number}} [state] - The history state to restore from.
 */
function restoreScroll(state) {
	// If this exists, then this is a back navigation: restore the scroll position
	if (state) {
		window.scrollTo(state.__svelte_spa_router_scrollX, state.__svelte_spa_router_scrollY);
	} else {
		// Otherwise this is a forward navigation: scroll to top
		window.scrollTo(0, 0);
	}
}

// Internal function used by the link function
function updateLink(node, opts) {
	let href = opts.href || node.getAttribute('href');

	// Destination must start with '/' or '#/'
	if (href && equals(href.charAt(0), '/')) {
		// Add # to the href attribute
		href = '#' + href;
	} else if (!href || href.length < 2 || equals(href.slice(0, 2), '#/', false)) {
		throw Error('Invalid value for "href" attribute: ' + href);
	}

	node.setAttribute('href', href);

	node.addEventListener('click', (event) => {
		// Prevent default anchor onclick behaviour
		event.preventDefault();

		if (!opts.disabled) {
			scrollstateHistoryHandler(event.currentTarget.getAttribute('href'));
		}
	});
}

// Internal function that ensures the argument of the link action is always an object
function linkOpts(val) {
	if (val && equals(typeof val, 'string')) {
		return { href: val };
	} else {
		return val || {};
	}
}

/**
 * The handler attached to an anchor tag responsible for updating the
 * current history state with the current scroll state
 *
 * @param {string} href - Destination
 */
function scrollstateHistoryHandler(href) {
	// Setting the url (3rd arg) to href will break clicking for reasons, so don't try to do that
	history.replaceState(
		{
			...history.state,
			__svelte_spa_router_scrollX: window.scrollX,
			__svelte_spa_router_scrollY: window.scrollY
		},
		undefined
	);

	// This will force an update as desired, but this time our scroll state will be attached
	window.location.hash = href;
}

function Router($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, Router);

	/**
	 * Dictionary of all routes, in the format `'/path': component`.
	 *
	 * For example:
	 * ````js
	 * import HomeRoute from './routes/HomeRoute.svelte'
	 * import BooksRoute from './routes/BooksRoute.svelte'
	 * import NotFoundRoute from './routes/NotFoundRoute.svelte'
	 * routes = {
	 *     '/': HomeRoute,
	 *     '/books': BooksRoute,
	 *     '*': NotFoundRoute
	 * }
	 * ````
	 */
	let routes = prop($$props, 'routes', 24, () => ({}));

	/**
	 * Optional prefix for the routes in this router. This is useful for example in the case of nested routers.
	 */
	let prefix = prop($$props, 'prefix', 8, '');

	/**
	 * If set to true, the router will restore scroll positions on back navigation
	 * and scroll to top on forward navigation.
	 */
	let restoreScrollState = prop($$props, 'restoreScrollState', 8, false);

	/**
	 * Container for a route: path, component
	 */
	class RouteItem {
		/**
		 * Initializes the object and creates a regular expression from the path, using regexparam.
		 *
		 * @param {string} path - Path to the route (must start with '/' or '*')
		 * @param {SvelteComponent|WrappedComponent} component - Svelte component for the route, optionally wrapped
		 */
		constructor(path, component) {
			if (!component || equals(typeof component, 'function', false) && (equals(typeof component, 'object', false) || strict_equals(component._sveltesparouter, true, false))) {
				throw Error('Invalid component object');
			}

			// Path must be a regular or expression, or a string starting with '/' or '*'
			if (!path || equals(typeof path, 'string') && (path.length < 1 || equals(path.charAt(0), '/', false) && equals(path.charAt(0), '*', false)) || equals(typeof path, 'object') && !(path instanceof RegExp)) {
				throw Error('Invalid value for "path" argument - strings must start with / or *');
			}

			const { pattern, keys } = parse(path);

			this.path = path;

			// Check if the component is wrapped and we have conditions
			if (equals(typeof component, 'object') && strict_equals(component._sveltesparouter, true)) {
				this.component = component.component;
				this.conditions = component.conditions || [];
				this.userData = component.userData;
				this.props = component.props || {};
			} else {
				// Convert the component to a function that returns a Promise, to normalize it
				this.component = () => Promise.resolve(component);

				this.conditions = [];
				this.props = {};
			}

			this._pattern = pattern;
			this._keys = keys;
		}

		/**
		 * Checks if `path` matches the current route.
		 * If there's a match, will return the list of parameters from the URL (if any).
		 * In case of no match, the method will return `null`.
		 *
		 * @param {string} path - Path to test
		 * @returns {null|Object.<string, string>} List of paramters from the URL if there's a match, or `null` otherwise.
		 */
		match(path) {
			// If there's a prefix, check if it matches the start of the path.
			// If not, bail early, else remove it before we run the matching.
			if (prefix()) {
				if (equals(typeof prefix(), 'string')) {
					if (path.startsWith(prefix())) {
						path = path.substr(prefix().length) || '/';
					} else {
						return null;
					}
				} else if (prefix() instanceof RegExp) {
					const match = path.match(prefix());

					if (match && match[0]) {
						path = path.substr(match[0].length) || '/';
					} else {
						return null;
					}
				}
			}

			// Check if the pattern matches
			const matches = this._pattern.exec(path);

			if (strict_equals(matches, null)) {
				return null;
			}

			// If the input was a regular expression, this._keys would be false, so return matches as is
			if (strict_equals(this._keys, false)) {
				return matches;
			}

			const out = {};
			let i = 0;

			while (i < this._keys.length) {
				// In the match parameters, URL-decode all values
				try {
					out[this._keys[i]] = decodeURIComponent(matches[i + 1] || '') || null;
				} catch(e) {
					out[this._keys[i]] = null;
				}

				i++;
			}

			return out;
		}

		/**
		 * Dictionary with route details passed to the pre-conditions functions, as well as the `routeLoading`, `routeLoaded` and `conditionsFailed` events
		 * @typedef {Object} RouteDetail
		 * @property {string|RegExp} route - Route matched as defined in the route definition (could be a string or a reguar expression object)
		 * @property {string} location - Location path
		 * @property {string} querystring - Querystring from the hash
		 * @property {object} [userData] - Custom data passed by the user
		 * @property {SvelteComponent} [component] - Svelte component (only in `routeLoaded` events)
		 * @property {string} [name] - Name of the Svelte component (only in `routeLoaded` events)
		 */
		/**
		 * Executes all conditions (if any) to control whether the route can be shown. Conditions are executed in the order they are defined, and if a condition fails, the following ones aren't executed.
		 * 
		 * @param {RouteDetail} detail - Route detail
		 * @returns {boolean} Returns true if all the conditions succeeded
		 */
		async checkConditions(detail) {
			for (let i = 0; i < this.conditions.length; i++) {
				if (!(await track_reactivity_loss(this.conditions[i](detail)))()) {
					return false;
				}
			}

			return true;
		}
	}

	// Set up all routes
	const routesList = [];

	if (routes() instanceof Map) {
		// If it's a map, iterate on it right away
		routes().forEach((route, path) => {
			routesList.push(new RouteItem(path, route));
		});
	} else {
		// We have an object, so iterate on its own properties
		Object.keys(routes()).forEach((path) => {
			routesList.push(new RouteItem(path, routes()[path]));
		});
	}

	// Props for the component to render
	let component$1 = tag(mutable_source(null), 'component');

	let componentParams = tag(mutable_source(null), 'componentParams');
	let props = tag(mutable_source({}), 'props');

	// Event dispatcher from Svelte
	const dispatch = createEventDispatcher();

	// Just like dispatch, but executes on the next iteration of the event loop
	async function dispatchNextTick(name, detail) {
		// Execute this code when the current call stack is complete
		(await track_reactivity_loss(tick()))();

		dispatch(name, detail);
	}

	// If this is set, then that means we have popped into this var the state of our last scroll position
	let previousScrollState = null;

	// Update history.scrollRestoration depending on restoreScrollState
	let popStateChanged = null;

	if (restoreScrollState()) {
		popStateChanged = (event) => {
			// If this event was from our history.replaceState, event.state will contain
			// our scroll history. Otherwise, event.state will be null (like on forward
			// navigation)
			if (event.state && (event.state.__svelte_spa_router_scrollY || event.state.__svelte_spa_router_scrollX)) {
				previousScrollState = event.state;
			} else {
				previousScrollState = null;
			}
		};

		// This is removed in the destroy() invocation below
		window.addEventListener('popstate', popStateChanged);

		afterUpdate(() => {
			restoreScroll(previousScrollState);
		});
	}

	// Always have the latest value of loc
	let lastLoc = null;

	// Current object of the component loaded
	let componentObj = null;

	// Handle hash change events
	// Listen to changes in the $loc store and update the page
	// Do not use the $: syntax because it gets triggered by too many things
	const unsubscribeLoc = loc.subscribe(async (newLoc) => {
		lastLoc = newLoc;

		// Find a route matching the location
		let i = 0;

		while (i < routesList.length) {
			const match = routesList[i].match(newLoc.location);

			if (!match) {
				i++;

				continue;
			}

			const detail = {
				route: routesList[i].path,
				location: newLoc.location,
				querystring: newLoc.querystring,
				userData: routesList[i].userData,
				params: match && equals(typeof match, 'object') && Object.keys(match).length ? match : null
			};

			// Check if the route can be loaded - if all conditions succeed
			if (!(await track_reactivity_loss(routesList[i].checkConditions(detail)))()) {
				// Don't display anything
				set(component$1, null);

				componentObj = null;

				// Trigger an event to notify the user, then exit
				dispatchNextTick('conditionsFailed', detail);

				return;
			}

			// Trigger an event to alert that we're loading the route
			// We need to clone the object on every event invocation so we don't risk the object to be modified in the next tick
			dispatchNextTick('routeLoading', Object.assign({}, detail));

			// If there's a component to show while we're loading the route, display it
			const obj = routesList[i].component;

			// Do not replace the component if we're loading the same one as before, to avoid the route being unmounted and re-mounted
			if (equals(componentObj, obj, false)) {
				if (obj.loading) {
					set(component$1, obj.loading);
					componentObj = obj;
					set(componentParams, obj.loadingParams);
					set(props, {});

					// Trigger the routeLoaded event for the loading component
					// Create a copy of detail so we don't modify the object for the dynamic route (and the dynamic route doesn't modify our object too)
					dispatchNextTick('routeLoaded', Object.assign({}, detail, {
						component: get$1(component$1),
						name: get$1(component$1).name,
						params: get$1(componentParams)
					}));
				} else {
					set(component$1, null);
					componentObj = null;
				}

				// Invoke the Promise
				const loaded = (await track_reactivity_loss(obj()))();

				// Now that we're here, after the promise resolved, check if we still want this component, as the user might have navigated to another page in the meanwhile
				if (equals(newLoc, lastLoc, false)) {
					// Don't update the component, just exit
					return;
				}

				// If there is a "default" property, which is used by async routes, then pick that
				set(component$1, loaded && loaded.default || loaded);

				componentObj = obj;
			}

			// Set componentParams only if we have a match, to avoid a warning similar to `<Component> was created with unknown prop 'params'`
			// Of course, this assumes that developers always add a "params" prop when they are expecting parameters
			if (match && equals(typeof match, 'object') && Object.keys(match).length) {
				set(componentParams, match);
			} else {
				set(componentParams, null);
			}

			// Set static props, if any
			set(props, routesList[i].props);

			// Dispatch the routeLoaded event then exit
			// We need to clone the object on every event invocation so we don't risk the object to be modified in the next tick
			dispatchNextTick('routeLoaded', Object.assign({}, detail, {
				component: get$1(component$1),
				name: get$1(component$1).name,
				params: get$1(componentParams)
			})).then(() => {
				params.set(get$1(componentParams));
			});

			return;
		}

		// If we're still here, there was no match, so show the empty component
		set(component$1, null);

		componentObj = null;
		params.set(undefined);
	});

	onDestroy(() => {
		unsubscribeLoc();
		popStateChanged && window.removeEventListener('popstate', popStateChanged);
	});

	legacy_pre_effect(() => (deep_read_state(restoreScrollState())), () => {
		history.scrollRestoration = restoreScrollState() ? 'manual' : 'auto';
	});

	legacy_pre_effect_reset();

	var $$exports = { ...legacy_api() };

	init();

	var fragment = comment();
	var node_1 = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			var fragment_1 = comment();
			var node_2 = first_child(fragment_1);

			add_svelte_meta(
				() => component(node_2, () => get$1(component$1), ($$anchor, $$component) => {
					$$component($$anchor, spread_props(
						{
							get params() {
								return get$1(componentParams);
							}
						},
						() => get$1(props),
						{
							$$events: {
								routeEvent: function ($$arg) {
									bubble_event.call(this, $$props, $$arg);
								}
							}
						}
					));
				}),
				'component',
				Router,
				240,
				4,
				{ componentTag: 'svelte:component' }
			);

			append($$anchor, fragment_1);
		};

		var alternate = ($$anchor) => {
			var fragment_2 = comment();
			var node_3 = first_child(fragment_2);

			add_svelte_meta(
				() => component(node_3, () => get$1(component$1), ($$anchor, $$component) => {
					$$component($$anchor, spread_props(() => get$1(props), {
						$$events: {
							routeEvent: function ($$arg) {
								bubble_event.call(this, $$props, $$arg);
							}
						}
					}));
				}),
				'component',
				Router,
				247,
				4,
				{ componentTag: 'svelte:component' }
			);

			append($$anchor, fragment_2);
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (get$1(componentParams)) $$render(consequent); else $$render(alternate, -1);
			}),
			'if',
			Router,
			239,
			0
		);
	}

	append($$anchor, fragment);

	return pop($$exports);
}

/**
 * @typedef {Object} WrappedComponent Object returned by the `wrap` method
 * @property {SvelteComponent} component - Component to load (this is always asynchronous)
 * @property {RoutePrecondition[]} [conditions] - Route pre-conditions to validate
 * @property {Object} [props] - Optional dictionary of static props
 * @property {Object} [userData] - Optional user data dictionary
 * @property {bool} _sveltesparouter - Internal flag; always set to true
 */

/**
 * @callback AsyncSvelteComponent
 * @returns {Promise<SvelteComponent>} Returns a Promise that resolves with a Svelte component
 */

/**
 * @callback RoutePrecondition
 * @param {RouteDetail} detail - Route detail object
 * @returns {boolean|Promise<boolean>} If the callback returns a false-y value, it's interpreted as the precondition failed, so it aborts loading the component (and won't process other pre-condition callbacks)
 */

/**
 * @typedef {Object} WrapOptions Options object for the call to `wrap`
 * @property {SvelteComponent} [component] - Svelte component to load (this is incompatible with `asyncComponent`)
 * @property {AsyncSvelteComponent} [asyncComponent] - Function that returns a Promise that fulfills with a Svelte component (e.g. `{asyncComponent: () => import('Foo.svelte')}`)
 * @property {SvelteComponent} [loadingComponent] - Svelte component to be displayed while the async route is loading (as a placeholder); when unset or false-y, no component is shown while component
 * @property {object} [loadingParams] - Optional dictionary passed to the `loadingComponent` component as params (for an exported prop called `params`)
 * @property {object} [userData] - Optional object that will be passed to events such as `routeLoading`, `routeLoaded`, `conditionsFailed`
 * @property {object} [props] - Optional key-value dictionary of static props that will be passed to the component. The props are expanded with {...props}, so the key in the dictionary becomes the name of the prop.
 * @property {RoutePrecondition[]|RoutePrecondition} [conditions] - Route pre-conditions to add, which will be executed in order
 */

/**
 * Wraps a component to enable multiple capabilities:
 * 1. Using dynamically-imported component, with (e.g. `{asyncComponent: () => import('Foo.svelte')}`), which also allows bundlers to do code-splitting.
 * 2. Adding route pre-conditions (e.g. `{conditions: [...]}`)
 * 3. Adding static props that are passed to the component
 * 4. Adding custom userData, which is passed to route events (e.g. route loaded events) or to route pre-conditions (e.g. `{userData: {foo: 'bar}}`)
 * 
 * @param {WrapOptions} args - Arguments object
 * @returns {WrappedComponent} Wrapped component
 */
function wrap(args) {
    if (!args) {
        throw Error('Parameter args is required')
    }

    // We need to have one and only one of component and asyncComponent
    // This does a "XNOR"
    if (!args.component == !args.asyncComponent) {
        throw Error('One and only one of component and asyncComponent is required')
    }

    // If the component is not async, wrap it into a function returning a Promise
    if (args.component) {
        args.asyncComponent = () => Promise.resolve(args.component);
    }

    // Parameter asyncComponent and each item of conditions must be functions
    if (typeof args.asyncComponent != 'function') {
        throw Error('Parameter asyncComponent must be a function')
    }
    if (args.conditions) {
        // Ensure it's an array
        if (!Array.isArray(args.conditions)) {
            args.conditions = [args.conditions];
        }
        for (let i = 0; i < args.conditions.length; i++) {
            if (!args.conditions[i] || typeof args.conditions[i] != 'function') {
                throw Error('Invalid parameter conditions[' + i + ']')
            }
        }
    }

    // Check if we have a placeholder component
    if (args.loadingComponent) {
        args.asyncComponent.loading = args.loadingComponent;
        args.asyncComponent.loadingParams = args.loadingParams || undefined;
    }

    // Returns an object that contains all the functions to execute too
    // The _sveltesparouter flag is to confirm the object was created by this router
    const obj = {
        component: args.asyncComponent,
        userData: args.userData,
        conditions: (args.conditions && args.conditions.length) ? args.conditions : undefined,
        props: (args.props && Object.keys(args.props).length) ? args.props : {},
        _sveltesparouter: true
    };

    return obj
}

/**
 * Creates store of default pages.
 *
 * Having a title means inclusion in main tabs.
 *
 * @return {Object}
 */
function createPages() {
	// NOTE: get() only resolves after initialization, hence arrow functions for getting titles.
	const { subscribe, set, update } = writable( [] );

	return {
		subscribe,
		set,
		add( page ) {
			update( $pages => {
				return [...$pages, page]
					.sort( ( a, b ) => {
						return a.position - b.position;
					} );
			} );
		},
		withPrefix( prefix = null ) {
			return get( this ).filter( ( page ) => {
				return (prefix && page.route.startsWith( prefix )) || !prefix;
			} );
		},
		routes( prefix = null ) {
			let defaultComponent = null;
			let defaultUserData = null;
			const routes = new Map();

			// If a page can be enabled/disabled, check whether it is enabled before displaying.
			const conditions = [
				( detail ) => {
					if (
						detail.hasOwnProperty( "userData" ) &&
						detail.userData.hasOwnProperty( "page" ) &&
						detail.userData.page.hasOwnProperty( "enabled" )
					) {
						return detail.userData.page.enabled();
					}

					return true;
				}
			];

			for ( const page of this.withPrefix( prefix ) ) {
				const userData = { page: page };

				let route = page.route;

				if ( prefix && route !== prefix + "/*" ) {
					route = route.replace( prefix, "" );
				}

				routes.set( route, wrap( {
					component: page.component,
					userData: userData,
					conditions: conditions,
					props: {
						onRouteEvent: this.onRouteEvent.bind( this )
					}
				} ) );

				if ( !defaultComponent && page.default ) {
					defaultComponent = page.component;
					defaultUserData = userData;
				}
			}

			if ( defaultComponent ) {
				routes.set( "*", wrap( {
					component: defaultComponent,
					userData: defaultUserData,
					conditions: conditions,
					props: {
						onRouteEvent: this.onRouteEvent.bind( this )
					}
				} ) );
			}

			return routes;
		},
		handleRouteEvent( detail ) {
			if ( detail.hasOwnProperty( "event" ) ) {
				if ( !detail.hasOwnProperty( "data" ) ) {
					detail.data = {};
				}

				// Find the first page that wants to handle the event
				// , but also let other pages see the event
				// so they can set any initial state etc.
				let route = false;
				for ( const page of get( this ).values() ) {
					if ( page.events && page.events[ detail.event ] && page.events[ detail.event ]( detail.data ) && !route ) {
						route = page.route;
					}
				}

				if ( route ) {
					return route;
				}
			}

			if ( detail.hasOwnProperty( "default" ) ) {
				return detail.default;
			}

			return false;
		},
		/**
		 * Handles events published by the router.
		 *
		 * This handler gives pages a chance to put their hand up and
		 * provide a new route to be navigated to in response
		 * to some event.
		 * e.g. settings saved resulting in a question being asked.
		 *
		 * @param {Object} event
		 */
		onRouteEvent( event ) {
			const route = this.handleRouteEvent( event );

			if ( route ) {
				push( route );
			}
		}
	};
}

const pages = createPages();

// Convenience readable store of all routes.
const routes = derived( pages, () => {
	return pages.routes();
} );

Page[FILENAME] = 'ui/components/Page.svelte';

var root$U = add_locations(from_html(`<div><!></div>`), Page[FILENAME], [[41, 0]]);

function Page($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Page);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $location = () => (
		validate_store(location$1, 'location'),
		store_get(location$1, '$location', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {boolean} [subpage] - In some scenarios a Page should have some SubPage behaviours.
	 * @property {any} [initialSettings]
	 * @property {import("svelte").Snippet} [children]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, ""),
		subpage = prop($$props, 'subpage', 3, false),
		initialSettings = prop($$props, 'initialSettings', 19, $current_settings);

	// When a page is created, store a copy of the initial settings
	// so they can be compared with any changes later.
	// svelte-ignore state_referenced_locally
	setContext("initialSettings", initialSettings());

	// Tell the route event handlers about the initial settings too.
	onMount(() => {
		$$props.onRouteEvent({
			event: "page.initial.settings",
			data: { settings: initialSettings(), location: $location() }
		});
	});

	var $$exports = { ...legacy_api() };
	var div = root$U();
	let classes;
	var node = child(div);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', Page, 42, 1, { snippetName: 'children' });
	template_effect(() => classes = set_class(div, 1, `page-wrapper ${name() ?? ''}`, null, classes, { subpage: subpage() }));
	root$U.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Button[FILENAME] = 'ui/components/Button.svelte';

var root$T = add_locations(from_html(`<img/>`), Button[FILENAME], [[86, 2]]);
var root_1$m = add_locations(from_html(`<button><!> <!></button>`), Button[FILENAME], [[65, 0]]);

function Button($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Button);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [ref]
	 * @property {boolean} [extraSmall] - Button sizes, medium is the default.
	 * @property {boolean} [small]
	 * @property {boolean} [large]
	 * @property {any} [medium]
	 * @property {boolean} [primary] - Button styles, outline is the default.
	 * @property {boolean} [expandable]
	 * @property {boolean} [refresh]
	 * @property {any} [outline]
	 * @property {boolean} [disabled] - Is the button disabled? Defaults to false.
	 * @property {boolean} [expanded] - Is the button in an expanded state? Defaults to false.
	 * @property {boolean} [refreshing] - Is the button in a refreshing state? Defaults to false.
	 * @property {string} [title] - A button can have a title, most useful to give a reason when disabled.
	 * @property {import("svelte").Snippet} [children]
	 * @property {string} [class]
	 * @property {function} [onclick]
	 * @property {function} [onfocusout]
	 * @property {function} [onCancel] - Callback for custom cancel event.
	 */
	/** @type {Props} */
	let ref = prop($$props, 'ref', 31, () => tag_proxy(proxy({}), 'ref')),
		extraSmall = prop($$props, 'extraSmall', 3, false),
		small = prop($$props, 'small', 3, false),
		large = prop($$props, 'large', 3, false),
		medium = prop($$props, 'medium', 19, () => !extraSmall() && !small() && !large()),
		primary = prop($$props, 'primary', 3, false),
		expandable = prop($$props, 'expandable', 3, false),
		refresh = prop($$props, 'refresh', 3, false),
		outline = prop($$props, 'outline', 19, () => !primary() && !expandable() && !refresh()),
		disabled = prop($$props, 'disabled', 3, false),
		expanded = prop($$props, 'expanded', 3, false),
		refreshing = prop($$props, 'refreshing', 3, false),
		title = prop($$props, 'title', 3, ""),
		classes = prop($$props, 'class', 3, ""),
		onCancel = prop($$props, 'onCancel', 19, () => ({}));

	/**
	 * Catch escape key and emit a custom cancel event.
	 *
	 * @param {KeyboardEvent} event
	 */
	function handleKeyup(event) {
		if (strict_equals(event.key, "Escape") && strict_equals(typeof onCancel(), "function")) {
			event.preventDefault();
			onCancel()();
		}
	}

	function refreshIcon(refreshing) {
		return $urls().assets + "img/icon/" + (refreshing ? "refresh-disabled.svg" : "refresh.svg");
	}

	var $$exports = { ...legacy_api() };
	var button = root_1$m();
	let classes_1;
	var node = child(button);

	{
		var consequent = ($$anchor) => {
			var img = root$T();
			let classes_2;

			template_effect(
				($0) => {
					classes_2 = set_class(img, 1, 'icon refresh', null, classes_2, { refreshing: refreshing() });
					set_attribute(img, 'src', $0);
					set_attribute(img, 'alt', title());
				},
				[() => refreshIcon(refreshing())]
			);

			root$T.hydrate_assign_locations(img);
			append($$anchor, img);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (refresh()) $$render(consequent);
			}),
			'if',
			Button,
			85,
			1
		);
	}

	var node_1 = sibling(node, 2);

	add_svelte_meta(() => snippet(node_1, () => $$props.children ?? noop), 'render', Button, 88, 1, { snippetName: 'children' });
	bind_this(button, ($$value) => ref($$value), () => ref());

	template_effect(() => {
		classes_1 = set_class(button, 1, clsx(classes()), null, classes_1, {
			'btn-xs': extraSmall(),
			'btn-sm': small(),
			'btn-md': medium(),
			'btn-lg': large(),
			'btn-primary': primary(),
			'btn-outline': outline(),
			'btn-expandable': expandable(),
			'btn-disabled': disabled(),
			'btn-expanded': expanded(),
			'btn-refresh': refresh(),
			'btn-refreshing': refreshing()
		});

		set_attribute(button, 'title', title());
		button.disabled = disabled() || refreshing();
	});

	delegated('click', button, function (...$$args) {
		apply(() => $$props.onclick, this, $$args, Button, [66, 2]);
	});

	delegated('focusout', button, function (...$$args) {
		apply(() => $$props.onfocusout, this, $$args, Button, [82, 2]);
	});

	delegated('keyup', button, handleKeyup);
	root_1$m.hydrate_assign_locations(button);
	append($$anchor, button);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click', 'focusout', 'keyup']);

Notification[FILENAME] = 'ui/components/Notification.svelte';

var root$S = add_locations(from_html(`<div class="icon type"><img class="icon type"/></div>`), Notification[FILENAME], [[122, 3, [[123, 4]]]]);
var root_1$l = add_locations(from_html(`<p></p>`), Notification[FILENAME], [[131, 7]]);
var root_2$e = add_locations(from_html(`<h3></h3>`), Notification[FILENAME], [[133, 7]]);
var root_3$8 = add_locations(from_html(`<button class="dismiss"> </button> <!>`, 1), Notification[FILENAME], [[137, 6]]);
var root_4$6 = add_locations(from_html(`<button class="icon close"></button>`), Notification[FILENAME], [[142, 6]]);
var root_5$5 = add_locations(from_html(`<div class="heading"><!> <!></div>`), Notification[FILENAME], [[128, 4]]);
var root_6$5 = add_locations(from_html(`<p></p>`), Notification[FILENAME], [[148, 4]]);
var root_7$4 = add_locations(from_html(`<p class="links"></p>`), Notification[FILENAME], [[151, 4]]);
var root_8$3 = add_locations(from_html(`<div><div class="content"><!> <div class="body"><!> <!> <!> <!></div></div> <!></div>`), Notification[FILENAME], [[108, 0, [[120, 1, [[126, 2]]]]]]);

function Notification($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Notification);

	var $$ownership_validator = create_ownership_validator($$props);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [notification]
	 * @property {any} [unique_id]
	 * @property {any} [inline]
	 * @property {any} [wordpress]
	 * @property {any} [success]
	 * @property {any} [warning]
	 * @property {any} [error]
	 * @property {any} [heading]
	 * @property {any} [dismissible]
	 * @property {any} [icon]
	 * @property {any} [plainHeading]
	 * @property {any} [extra]
	 * @property {any} [links]
	 * @property {boolean} [expandable]
	 * @property {boolean} [expanded]
	 * @property {import("svelte").Snippet} [children]
	 * @property {import("svelte").Snippet} [details]
	 * @property {string} [class]
	 */
	/** @type {Props} */
	let notification = prop($$props, 'notification', 31, () => tag_proxy(proxy({}), 'notification')),
		unique_id = prop($$props, 'unique_id', 19, () => notification().id ? notification().id : ""),
		inline = prop($$props, 'inline', 19, () => notification().inline ? notification().inline : false),
		wordpress = prop($$props, 'wordpress', 19, () => notification().wordpress ? notification().wordpress : false),
		success = prop($$props, 'success', 19, () => strict_equals(notification().type, "success")),
		warning = prop($$props, 'warning', 19, () => strict_equals(notification().type, "warning")),
		error = prop($$props, 'error', 19, () => strict_equals(notification().type, "error")),
		heading = prop($$props, 'heading', 19, () => notification().hasOwnProperty("heading") && notification().heading.trim().length ? notification().heading.trim() : ""),
		dismissible = prop($$props, 'dismissible', 19, () => notification().dismissible ? notification().dismissible : false),
		icon = prop($$props, 'icon', 19, () => notification().icon ? notification().icon : false),
		plainHeading = prop($$props, 'plainHeading', 19, () => notification().plainHeading ? notification().plainHeading : false),
		extra = prop($$props, 'extra', 19, () => notification().extra ? notification().extra : ""),
		links = prop($$props, 'links', 19, () => notification().links ? notification().links : []),
		expandable = prop($$props, 'expandable', 3, false),
		expanded = prop($$props, 'expanded', 15, false),
		classes = prop($$props, 'class', 3, "");

	let info = tag(state(false), 'info');

	// It's possible to set type purely by component property,
	// but we need notification.type to be correct too.
	user_effect(() => {
		if (success()) {
			$$ownership_validator.mutation('notification', ['notification', 'type'], notification(notification().type = "success", true), 55, 3);
		} else if (warning()) {
			$$ownership_validator.mutation('notification', ['notification', 'type'], notification(notification().type = "warning", true), 57, 3);
		} else if (error()) {
			$$ownership_validator.mutation('notification', ['notification', 'type'], notification(notification().type = "error", true), 59, 3);
		} else {
			set(info, true);
			$$ownership_validator.mutation('notification', ['notification', 'type'], notification(notification().type = "info", true), 62, 3);
		}
	});

	/**
	 * Returns the icon URL for the notification.
	 *
	 * @param {string|boolean} icon
	 * @param {string} notificationType
	 *
	 * @return {string}
	 */
	function getIconURL(icon, notificationType) {
		if (icon) {
			return $urls().assets + "img/icon/" + icon;
		}

		return $urls().assets + "img/icon/notification-" + notificationType + ".svg";
	}

	let iconURL = tag(user_derived(() => getIconURL(icon(), notification().type)), 'iconURL');

	// We need to change various properties and alignments if text is multiline.
	let iconHeight = tag(state(0), 'iconHeight');

	let bodyHeight = tag(state(0), 'bodyHeight');
	let multiline = tag(user_derived(() => get$1(iconHeight) && get$1(bodyHeight) && get$1(bodyHeight) > get$1(iconHeight)), 'multiline');

	/**
	 * Builds a links row from an array of HTML links.
	 *
	 * @param {array} links
	 *
	 * @return {string}
	 */
	function getLinksHTML(links) {
		if (links.length) {
			return links.join(" ");
		}

		return "";
	}

	let linksHTML = tag(user_derived(() => getLinksHTML(links())), 'linksHTML');
	var $$exports = { ...legacy_api() };
	var div = root_8$3();
	let classes_1;
	var div_1 = child(div);
	var node = child(div_1);

	{
		var consequent = ($$anchor) => {
			var div_2 = root$S();
			var img = only_child(div_2);

			template_effect(() => {
				set_attribute(img, 'src', get$1(iconURL));
				set_attribute(img, 'alt', `${notification().type ?? ''} icon`);
			});

			bind_element_size(div_2, 'clientHeight', function set$1($$value) {
				set(iconHeight, $$value);
			});

			root$S.hydrate_assign_locations(div_2);
			append($$anchor, div_2);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(iconURL)) $$render(consequent);
			}),
			'if',
			Notification,
			121,
			2
		);
	}

	var div_3 = sibling(node, 2);
	var node_1 = child(div_3);

	{
		var consequent_6 = ($$anchor) => {
			var div_4 = root_5$5();
			var node_2 = child(div_4);

			{
				var consequent_2 = ($$anchor) => {
					var fragment = comment();
					var node_3 = first_child(fragment);

					{
						var consequent_1 = ($$anchor) => {
							var p = root_1$l();

							html(p, heading, true, void 0, void 0, void 0, [Notification[FILENAME], 131, 10]);
							root_1$l.hydrate_assign_locations(p);
							append($$anchor, p);
						};

						var alternate = ($$anchor) => {
							var h3 = root_2$e();

							html(h3, heading, true, void 0, void 0, void 0, [Notification[FILENAME], 133, 11]);
							root_2$e.hydrate_assign_locations(h3);
							append($$anchor, h3);
						};

						add_svelte_meta(
							() => if_block(node_3, ($$render) => {
								if (plainHeading()) $$render(consequent_1); else $$render(alternate, -1);
							}),
							'if',
							Notification,
							130,
							6
						);
					}

					append($$anchor, fragment);
				};

				add_svelte_meta(
					() => if_block(node_2, ($$render) => {
						if (heading()) $$render(consequent_2);
					}),
					'if',
					Notification,
					129,
					5
				);
			}

			var node_4 = sibling(node_2, 2);

			{
				var consequent_3 = ($$anchor) => {
					var fragment_1 = root_3$8();
					var button = first_child(fragment_1);
					var text = only_child(button, true);
					var node_5 = sibling(button, 2);

					{
						let $0 = user_derived(() => expanded() ? $strings().hide_details : $strings().show_details);

						add_svelte_meta(
							() => Button(node_5, {
								expandable: true,
								get expanded() {
									return expanded();
								},
								onclick: () => expanded(!expanded()),
								get title() {
									return get$1($0);
								}
							}),
							'component',
							Notification,
							138,
							6,
							{ componentTag: 'Button' }
						);
					}

					template_effect(() => set_text(text, $strings().dismiss_all));

					delegated('click', button, function click(event) {
						event.preventDefault();
						notifications.dismiss(unique_id());
					});

					root_3$8.hydrate_assign_locations(fragment_1);
					append($$anchor, fragment_1);
				};

				var consequent_4 = ($$anchor) => {
					{
						let $0 = user_derived(() => expanded() ? $strings().hide_details : $strings().show_details);

						add_svelte_meta(
							() => Button($$anchor, {
								expandable: true,
								get expanded() {
									return expanded();
								},
								onclick: () => expanded(!expanded()),
								get title() {
									return get$1($0);
								}
							}),
							'component',
							Notification,
							140,
							6,
							{ componentTag: 'Button' }
						);
					}
				};

				var consequent_5 = ($$anchor) => {
					var button_1 = root_4$6();

					template_effect(() => set_attribute(button_1, 'title', $strings()["dismiss_notice"]));

					delegated('click', button_1, function click_1(event) {
						event.preventDefault();
						notifications.dismiss(unique_id());
					});

					root_4$6.hydrate_assign_locations(button_1);
					append($$anchor, button_1);
				};

				add_svelte_meta(
					() => if_block(node_4, ($$render) => {
						if (dismissible() && expandable()) $$render(consequent_3); else if (expandable()) $$render(consequent_4, 1); else if (dismissible()) $$render(consequent_5, 2);
					}),
					'if',
					Notification,
					136,
					5
				);
			}
			root_5$5.hydrate_assign_locations(div_4);
			append($$anchor, div_4);
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (heading() || dismissible() || expandable()) $$render(consequent_6);
			}),
			'if',
			Notification,
			127,
			3
		);
	}

	var node_6 = sibling(node_1, 2);

	add_svelte_meta(() => snippet(node_6, () => $$props.children ?? noop), 'render', Notification, 146, 3, { snippetName: 'children' });

	var node_7 = sibling(node_6, 2);

	{
		var consequent_7 = ($$anchor) => {
			var p_1 = root_6$5();

			html(p_1, extra, true, void 0, void 0, void 0, [Notification[FILENAME], 148, 7]);
			root_6$5.hydrate_assign_locations(p_1);
			append($$anchor, p_1);
		};

		add_svelte_meta(
			() => if_block(node_7, ($$render) => {
				if (extra()) $$render(consequent_7);
			}),
			'if',
			Notification,
			147,
			3
		);
	}

	var node_8 = sibling(node_7, 2);

	{
		var consequent_8 = ($$anchor) => {
			var p_2 = root_7$4();

			html(p_2, () => get$1(linksHTML), true, void 0, void 0, void 0, [Notification[FILENAME], 151, 21]);
			root_7$4.hydrate_assign_locations(p_2);
			append($$anchor, p_2);
		};

		add_svelte_meta(
			() => if_block(node_8, ($$render) => {
				if (get$1(linksHTML)) $$render(consequent_8);
			}),
			'if',
			Notification,
			150,
			3
		);
	}

	var node_9 = sibling(div_1, 2);

	add_svelte_meta(() => snippet(node_9, () => $$props.details ?? noop), 'render', Notification, 155, 1, { snippetName: 'details' });

	template_effect(() => classes_1 = set_class(div, 1, `notification ${classes() ?? ''}`, null, classes_1, {
		inline: inline(),
		wordpress: wordpress(),
		success: success(),
		warning: warning(),
		error: error(),
		info: get$1(info),
		multiline: get$1(multiline),
		expandable: expandable(),
		expanded: expanded()
	}));

	bind_element_size(div_3, 'clientHeight', function set$1($$value) {
		set(bodyHeight, $$value);
	});

	root_8$3.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click']);

Notifications[FILENAME] = 'ui/components/Notifications.svelte';

var root$R = add_locations(from_html(`<p></p>`), Notifications[FILENAME], [[35, 6]]);
var root_1$k = add_locations(from_html(`<div id="notifications" class="notifications wrapper"></div>`), Notifications[FILENAME], [[29, 1]]);

function Notifications($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Notifications);

	const $notifications = () => (
		validate_store(notifications, 'notifications'),
		store_get(notifications, '$notifications', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [component]
	 * @property {string} [tab]
	 * @property {string} [tabParent]
	 */
	/** @type {Props} */
	let component$1 = prop($$props, 'component', 3, Notification),
		tab = prop($$props, 'tab', 3, ""),
		tabParent = prop($$props, 'tabParent', 3, "");

	/**
	 * Render the notification or not?
	 */
	function renderNotification(notification) {
		let not_dismissed = !notification.dismissed;
		let valid_parent_tab = strict_equals(notification.only_show_on_tab, tab()) && strict_equals(notification.hide_on_parent, true, false);
		let valid_sub_tab = strict_equals(notification.only_show_on_tab, tabParent());
		let show_on_all_tabs = !notification.only_show_on_tab;

		return not_dismissed && (valid_parent_tab || valid_sub_tab || show_on_all_tabs);
	}

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent_2 = ($$anchor) => {
			var div = root_1$k();

			add_svelte_meta(
				() => each(div, 5, $notifications, (notification) => notification.render_key, ($$anchor, notification) => {
					var fragment_1 = comment();
					var node_1 = first_child(fragment_1);

					{
						var consequent_1 = ($$anchor) => {
							const NotificationComponent = tag(user_derived(component$1), 'NotificationComponent');

							get$1(NotificationComponent);

							var fragment_2 = comment();
							var node_2 = first_child(fragment_2);

							add_svelte_meta(
								() => component(node_2, () => get$1(NotificationComponent), ($$anchor, NotificationComponent_1) => {
									NotificationComponent_1($$anchor, {
										get notification() {
											return get$1(notification);
										},

										children: wrap_snippet(Notifications, ($$anchor, $$slotProps) => {
											var fragment_3 = comment();
											var node_3 = first_child(fragment_3);

											{
												var consequent = ($$anchor) => {
													var p = root$R();

													html(p, () => get$1(notification).message, true, void 0, void 0, void 0, [Notifications[FILENAME], 35, 9]);
													reset(p);
													root$R.hydrate_assign_locations(p);
													append($$anchor, p);
												};

												add_svelte_meta(
													() => if_block(node_3, ($$render) => {
														if (get$1(notification).message) $$render(consequent);
													}),
													'if',
													Notifications,
													34,
													5
												);
											}

											append($$anchor, fragment_3);
										}),
										$$slots: { default: true }
									});
								}),
								'component',
								Notifications,
								33,
								4,
								{ componentTag: 'NotificationComponent' }
							);

							append($$anchor, fragment_2);
						};

						var d = user_derived(() => renderNotification(get$1(notification)));

						add_svelte_meta(
							() => if_block(node_1, ($$render) => {
								if (get$1(d)) $$render(consequent_1);
							}),
							'if',
							Notifications,
							31,
							3
						);
					}

					append($$anchor, fragment_1);
				}),
				'each',
				Notifications,
				30,
				2
			);
			root_1$k.hydrate_assign_locations(div);
			append($$anchor, div);
		};

		var d_1 = user_derived(() => $notifications().length && Object.values($notifications()).filter((notification) => renderNotification(notification)).length);

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(d_1)) $$render(consequent_2);
			}),
			'if',
			Notifications,
			28,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SubNavItem[FILENAME] = 'ui/components/SubNavItem.svelte';

var root$Q = add_locations(from_html(`<div><img class="notice-icon svelte-1gifctk"/></div>`), SubNavItem[FILENAME], [[27, 3, [[28, 4]]]]);
var root_1$j = add_locations(from_html(`<li><a> <!></a></li>`), SubNavItem[FILENAME], [[15, 0, [[16, 1]]]]);

function SubNavItem($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SubNavItem);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $location = () => (
		validate_store(location$1, 'location'),
		store_get(location$1, '$location', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	let focus = tag(state(false), 'focus');
	let hover = tag(state(false), 'hover');
	let showIcon = tag(user_derived(() => strict_equals(typeof $$props.page.noticeIcon, "string") && ["warning", "error"].includes($$props.page.noticeIcon)), 'showIcon');

	let iconUrl = tag(
		user_derived(() => get$1(showIcon)
			? $urls().assets + "img/icon/tab-notifier-" + $$props.page.noticeIcon + ".svg"
			: ""),
		'iconUrl'
	);

	var $$exports = { ...legacy_api() };
	var li = root_1$j();
	let classes;
	var a = child(li);
	var text = child(a);
	var node = sibling(text);

	{
		var consequent = ($$anchor) => {
			var div = root$Q();
			var img = only_child(div);

			template_effect(() => {
				set_class(div, 1, `notice-icon-wrapper notice-icon-${$$props.page.noticeIcon ?? ''}`, 'svelte-1gifctk');
				set_attribute(img, 'src', get$1(iconUrl));
				set_attribute(img, 'alt', $$props.page.noticeIcon);
			});

			root$Q.hydrate_assign_locations(div);
			append($$anchor, div);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(showIcon)) $$render(consequent);
			}),
			'if',
			SubNavItem,
			26,
			2
		);
	}
	action(a, ($$node) => link?.($$node));

	template_effect(
		($0, $1) => {
			classes = set_class(li, 1, 'subnav-item', null, classes, {
				active: strict_equals($location(), $$props.page.route),
				focus: get$1(focus),
				hover: get$1(hover),
				'has-icon': get$1(showIcon)
			});

			set_attribute(a, 'href', $$props.page.route);
			set_attribute(a, 'title', $0);
			set_text(text, `${$1 ?? ''} `);
		},
		[() => $$props.page.title(), () => $$props.page.title()]
	);

	delegated('focusin', a, function focusin() {
		return set(focus, true);
	});

	delegated('focusout', a, function focusout() {
		return set(focus, false);
	});

	event('mouseenter', a, function mouseenter() {
		return set(hover, true);
	});

	event('mouseleave', a, function mouseleave() {
		return set(hover, false);
	});

	root_1$j.hydrate_assign_locations(li);
	append($$anchor, li);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['focusin', 'focusout']);

SubNav[FILENAME] = 'ui/components/SubNav.svelte';

var root$P = add_locations(from_html(`<li class="step-arrow"><img alt=""/></li>`), SubNav[FILENAME], [[30, 4, [[31, 5]]]]);
var root_1$i = from_html(`<!> <!>`, 1);
var root_2$d = add_locations(from_html(`<ul></ul>`), SubNav[FILENAME], [[25, 1]]);

function SubNav($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SubNav);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {any} [items]
	 * @property {boolean} [subpage]
	 * @property {boolean} [progress]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "media"),
		items = prop($$props, 'items', 19, () => []),
		subpage = prop($$props, 'subpage', 3, false),
		progress = prop($$props, 'progress', 3, false);

	let displayItems = tag(user_derived(() => items().filter((page) => page.title && (!page.hasOwnProperty("enabled") || strict_equals(page.enabled(), true)))), 'displayItems');
	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent_1 = ($$anchor) => {
			var ul = root_2$d();
			let classes;

			add_svelte_meta(
				() => each(ul, 21, () => get$1(displayItems), index, ($$anchor, page, index) => {
					var fragment_1 = root_1$i();
					var node_1 = first_child(fragment_1);

					add_svelte_meta(
						() => SubNavItem(node_1, {
							get page() {
								return get$1(page);
							}
						}),
						'component',
						SubNav,
						27,
						3,
						{ componentTag: 'SubNavItem' }
					);

					var node_2 = sibling(node_1, 2);

					{
						var consequent = ($$anchor) => {
							var li = root$P();
							var img = only_child(li);

							template_effect(() => set_attribute(img, 'src', $urls().assets + 'img/icon/subnav-arrow.svg'));
							root$P.hydrate_assign_locations(li);
							append($$anchor, li);
						};

						add_svelte_meta(
							() => if_block(node_2, ($$render) => {
								if (progress() && index < get$1(displayItems).length - 1) $$render(consequent);
							}),
							'if',
							SubNav,
							29,
							3
						);
					}

					append($$anchor, fragment_1);
				}),
				'each',
				SubNav,
				26,
				2
			);
			template_effect(() => classes = set_class(ul, 1, `subnav ${name() ?? ''}`, null, classes, { subpage: subpage(), progress: progress() }));
			root_2$d.hydrate_assign_locations(ul);
			append($$anchor, ul);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(displayItems)) $$render(consequent_1);
			}),
			'if',
			SubNav,
			24,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SubPages[FILENAME] = 'ui/components/SubPages.svelte';

var root$O = add_locations(from_html(`<div><!> <!></div>`), SubPages[FILENAME], [[24, 1]]);

function SubPages($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SubPages);

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {string} [prefix]
	 * @property {any} [routes]
	 * @property {import("svelte").Snippet} [children]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "sub"),
		prefix = prop($$props, 'prefix', 3, ""),
		routes = prop($$props, 'routes', 19, () => ({}));

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent_1 = ($$anchor) => {
			var div = root$O();
			var node_1 = child(div);

			add_svelte_meta(
				() => Router(node_1, {
					get routes() {
						return routes();
					},

					get prefix() {
						return prefix();
					},

					get onRouteEvent() {
						return $$props.onRouteEvent;
					}
				}),
				'component',
				SubPages,
				25,
				2,
				{ componentTag: 'Router' }
			);

			var node_2 = sibling(node_1, 2);

			{
				var consequent = ($$anchor) => {
					var fragment_1 = comment();
					var node_3 = first_child(fragment_1);

					add_svelte_meta(() => snippet(node_3, () => $$props.children), 'render', SubPages, 27, 3, { snippetName: 'children' });
					append($$anchor, fragment_1);
				};

				var alternate = ($$anchor) => {};

				add_svelte_meta(
					() => if_block(node_2, ($$render) => {
						if ($$props.children) $$render(consequent); else $$render(alternate, -1);
					}),
					'if',
					SubPages,
					26,
					2
				);
			}
			template_effect(() => set_class(div, 1, `${name() ?? ''}-page wrapper`));
			root$O.hydrate_assign_locations(div);
			append($$anchor, div);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (routes()) $$render(consequent_1);
			}),
			'if',
			SubPages,
			23,
			0
		);
	}

	append($$anchor, fragment);

	return pop($$exports);
}

// List of nodes to update
const nodes = [];

// Current location
let location;

// Function that updates all nodes marking the active ones
function checkActive(el) {
    const matchesLocation = el.pattern.test(location);
    toggleClasses(el, el.className, matchesLocation);
    toggleClasses(el, el.inactiveClassName, !matchesLocation);
}

function toggleClasses(el, className, shouldAdd) {
    (className || '').split(' ').forEach((cls) => {
        if (!cls) {
            return
        }
        // Remove the class firsts
        el.node.classList.remove(cls);

        // If the pattern doesn't match, then set the class
        if (shouldAdd) {
            el.node.classList.add(cls);
        }
    });
}

// Listen to changes in the location
loc.subscribe((value) => {
    // Update the location
    location = value.location + (value.querystring ? '?' + value.querystring : '');

    // Update all nodes
    nodes.map(checkActive);
});

/**
 * @typedef {Object} ActiveOptions
 * @property {string|RegExp} [path] - Path expression that makes the link active when matched (must start with '/' or '*'); default is the link's href
 * @property {string} [className] - CSS class to apply to the element when active; default value is "active"
 */

/**
 * Svelte Action for automatically adding the "active" class to elements (links, or any other DOM element) when the current location matches a certain path.
 * 
 * @param {HTMLElement} node - The target node (automatically set by Svelte)
 * @param {ActiveOptions|string|RegExp} [opts] - Can be an object of type ActiveOptions, or a string (or regular expressions) representing ActiveOptions.path.
 * @returns {{destroy: function(): void}} Destroy function
 */
function active(node, opts) {
    // Check options
    if (opts && (typeof opts == 'string' || (typeof opts == 'object' && opts instanceof RegExp))) {
        // Interpret strings and regular expressions as opts.path
        opts = {
            path: opts
        };
    }
    else {
        // Ensure opts is a dictionary
        opts = opts || {};
    }

    // Path defaults to link target
    if (!opts.path && node.hasAttribute('href')) {
        opts.path = node.getAttribute('href');
        if (opts.path && opts.path.length > 1 && opts.path.charAt(0) == '#') {
            opts.path = opts.path.substring(1);
        }
    }

    // Default class name
    if (!opts.className) {
        opts.className = 'active';
    }

    // If path is a string, it must start with '/' or '*'
    if (!opts.path || 
        typeof opts.path == 'string' && (opts.path.length < 1 || (opts.path.charAt(0) != '/' && opts.path.charAt(0) != '*'))
    ) {
        throw Error('Invalid value for "path" argument')
    }

    // If path is not a regular expression already, make it
    const {pattern} = typeof opts.path == 'string' ?
        parse(opts.path) :
        {pattern: opts.path};

    // Add the node to the list
    const el = {
        node,
        className: opts.className,
        inactiveClassName: opts.inactiveClassName,
        pattern
    };
    nodes.push(el);

    // Trigger the action right away
    checkActive(el);

    return {
        // When the element is destroyed, remove it from the list
        destroy() {
            nodes.splice(nodes.indexOf(el), 1);
        }
    }
}

SubPage[FILENAME] = 'ui/components/SubPage.svelte';

var root$N = add_locations(from_html(`<div><!></div>`), SubPage[FILENAME], [[15, 0]]);

function SubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SubPage);

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {string} [route]
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, ""),
		route = prop($$props, 'route', 3, "/");

	var $$exports = { ...legacy_api() };
	var div = root$N();
	var node = child(div);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', SubPage, 16, 1, { snippetName: 'children' });
	action(div, ($$node, $$action_arg) => active?.($$node, $$action_arg), route);
	template_effect(() => set_class(div, 1, name()));
	root$N.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

/** @import { BlurParams, CrossfadeParams, DrawParams, FadeParams, FlyParams, ScaleParams, SlideParams, TransitionConfig } from './public' */


/** @param {number} x */
const linear$1 = (x) => x;

/** @param {number} t */
function cubic_out(t) {
	const f = t - 1.0;
	return f * f * f + 1.0;
}

/**
 * Omits unresolved dimensions rather than passing invalid values to Web Animations.
 *
 * @param {string} property
 * @param {number} value
 * @param {number} t
 */
function css_dimension(property, value, t) {
	return Number.isNaN(value) ? '' : `${property}: ${t * value}px;`;
}

/**
 * Animates the opacity of an element from 0 to the current opacity for `in` transitions and from the current opacity to 0 for `out` transitions.
 *
 * @param {Element} node
 * @param {FadeParams} [params]
 * @returns {TransitionConfig}
 */
function fade(node, { delay = 0, duration = 400, easing = linear$1 } = {}) {
	const o = +getComputedStyle(node).opacity;
	return {
		delay,
		duration,
		easing,
		css: (t) => `opacity: ${t * o}`
	};
}

var slide_warning = false;

/**
 * Slides an element in and out.
 *
 * @param {Element} node
 * @param {SlideParams} [params]
 * @returns {TransitionConfig}
 */
function slide(node, { delay = 0, duration = 400, easing = cubic_out, axis = 'y' } = {}) {
	const style = getComputedStyle(node);

	if (DEV && !slide_warning && /(contents|inline|table)/.test(style.display)) {
		slide_warning = true;
		Promise.resolve().then(() => (slide_warning = false));
		transition_slide_display(style.display);
	}

	const opacity = +style.opacity;
	const primary_property = axis === 'y' ? 'height' : 'width';
	const primary_property_value = parseFloat(style[primary_property]);
	const secondary_properties = axis === 'y' ? ['top', 'bottom'] : ['left', 'right'];
	const capitalized_secondary_properties = secondary_properties.map(
		(e) => /** @type {'Left' | 'Right' | 'Top' | 'Bottom'} */ (`${e[0].toUpperCase()}${e.slice(1)}`)
	);
	const padding_start_value = parseFloat(style[`padding${capitalized_secondary_properties[0]}`]);
	const padding_end_value = parseFloat(style[`padding${capitalized_secondary_properties[1]}`]);
	const margin_start_value = parseFloat(style[`margin${capitalized_secondary_properties[0]}`]);
	const margin_end_value = parseFloat(style[`margin${capitalized_secondary_properties[1]}`]);
	const border_width_start_value = parseFloat(
		style[`border${capitalized_secondary_properties[0]}Width`]
	);
	const border_width_end_value = parseFloat(
		style[`border${capitalized_secondary_properties[1]}Width`]
	);
	return {
		delay,
		duration,
		easing,
		css: (t) =>
			'overflow: hidden;' +
			`opacity: ${Math.min(t * 20, 1) * opacity};` +
			css_dimension(primary_property, primary_property_value, t) +
			css_dimension(`padding-${secondary_properties[0]}`, padding_start_value, t) +
			css_dimension(`padding-${secondary_properties[1]}`, padding_end_value, t) +
			css_dimension(`margin-${secondary_properties[0]}`, margin_start_value, t) +
			css_dimension(`margin-${secondary_properties[1]}`, margin_end_value, t) +
			css_dimension(`border-${secondary_properties[0]}-width`, border_width_start_value, t) +
			css_dimension(`border-${secondary_properties[1]}-width`, border_width_end_value, t) +
			`min-${primary_property}: 0`
	};
}

/**
 * Animates the opacity and scale of an element. `in` transitions animate from the provided values, passed as parameters, to an element's current (default) values. `out` transitions animate from an element's default values to the provided values.
 *
 * @param {Element} node
 * @param {ScaleParams} [params]
 * @returns {TransitionConfig}
 */
function scale(
	node,
	{ delay = 0, duration = 400, easing = cubic_out, start = 0, opacity = 0 } = {}
) {
	const style = getComputedStyle(node);
	const target_opacity = +style.opacity;
	const transform = style.transform === 'none' ? '' : style.transform;
	const sd = 1 - start;
	const od = target_opacity * (1 - opacity);
	return {
		delay,
		duration,
		easing,
		css: (_t, u) => `
			transform: ${transform} scale(${1 - sd * u});
			opacity: ${target_opacity - od * u}
		`
	};
}

PanelContainer[FILENAME] = 'ui/components/PanelContainer.svelte';

var root$M = add_locations(from_html(`<div><!></div>`), PanelContainer[FILENAME], [[12, 0]]);

function PanelContainer($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, PanelContainer);

	/**
	 * @typedef {Object} Props
	 * @property {import("svelte").Snippet} [children]
	 * @property {string} [class]
	 */
	/** @type {Props} */
	let classes = prop($$props, 'class', 3, "");

	var $$exports = { ...legacy_api() };
	var div = root$M();
	var node = child(div);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', PanelContainer, 13, 1, { snippetName: 'children' });
	template_effect(() => set_class(div, 1, `panel-container ${classes() ?? ''}`));
	root$M.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

PanelRow[FILENAME] = 'ui/components/PanelRow.svelte';

var root$L = add_locations(from_html(`<div class="gradient svelte-q90jdq"></div>`), PanelRow[FILENAME], [[23, 2]]);
var root_1$h = add_locations(from_html(`<div><!> <!></div>`), PanelRow[FILENAME], [[21, 0]]);

function PanelRow($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, PanelRow);

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [header]
	 * @property {boolean} [footer]
	 * @property {boolean} [gradient]
	 * @property {import("svelte").Snippet} [children]
	 * @property {string} [class]
	 */
	/** @type {Props} */
	let header = prop($$props, 'header', 3, false),
		footer = prop($$props, 'footer', 3, false),
		gradient = prop($$props, 'gradient', 3, false),
		classes = prop($$props, 'class', 3, "");

	var $$exports = { ...legacy_api() };
	var div = root_1$h();
	let classes_1;
	var node = child(div);

	{
		var consequent = ($$anchor) => {
			var div_1 = root$L();

			root$L.hydrate_assign_locations(div_1);
			append($$anchor, div_1);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (gradient()) $$render(consequent);
			}),
			'if',
			PanelRow,
			22,
			1
		);
	}

	var node_1 = sibling(node, 2);

	add_svelte_meta(() => snippet(node_1, () => $$props.children ?? noop), 'render', PanelRow, 25, 1, { snippetName: 'children' });
	template_effect(() => classes_1 = set_class(div, 1, `panel-row ${classes() ?? ''}`, 'svelte-q90jdq', classes_1, { header: header(), footer: footer() }));
	root_1$h.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

DefinedInWPConfig[FILENAME] = 'ui/components/DefinedInWPConfig.svelte';

var root$K = add_locations(from_html(`<p class="wp-config"> </p>`), DefinedInWPConfig[FILENAME], [[14, 1]]);

function DefinedInWPConfig($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, DefinedInWPConfig);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [defined]
	 */
	/** @type {Props} */
	let defined = prop($$props, 'defined', 3, false);

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			var p = root$K();
			var text = only_child(p, true);

			template_effect(() => set_text(text, $strings().defined_in_wp_config));
			root$K.hydrate_assign_locations(p);
			append($$anchor, p);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (defined()) $$render(consequent);
			}),
			'if',
			DefinedInWPConfig,
			13,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

ToggleSwitch[FILENAME] = 'ui/components/ToggleSwitch.svelte';

var root$J = add_locations(from_html(`<div><input type="checkbox"/> <label class="toggle-label"><!></label></div>`), ToggleSwitch[FILENAME], [[19, 0, [[20, 1], [26, 1]]]]);

function ToggleSwitch($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, ToggleSwitch);

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {boolean} [checked]
	 * @property {boolean} [disabled]
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, ""),
		checked = prop($$props, 'checked', 15, false),
		disabled = prop($$props, 'disabled', 3, false);

	var $$exports = { ...legacy_api() };
	var div = root$J();
	let classes;
	var input = child(div);

	var label = sibling(input, 2);
	var node = child(label);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', ToggleSwitch, 27, 2, { snippetName: 'children' });

	template_effect(() => {
		classes = set_class(div, 1, 'toggle-switch', null, classes, { locked: disabled() });
		set_attribute(input, 'id', name());
		input.disabled = disabled();
		set_attribute(label, 'for', name());
	});

	bind_checked(
		input,
		function get() {
			return checked();
		},
		function set($$value) {
			checked($$value);
		}
	);

	root$J.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

HelpButton[FILENAME] = 'ui/components/HelpButton.svelte';

var root$I = add_locations(from_html(`<a class="help" target="_blank"><img class="icon help"/></a>`), HelpButton[FILENAME], [[25, 1, [[26, 2]]]]);

function HelpButton($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, HelpButton);

	const $docs = () => (
		validate_store(docs, 'docs'),
		store_get(docs, '$docs', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [key]
	 * @property {any} [url]
	 * @property {string} [desc]
	 */
	/** @type {Props} */
	let key = prop($$props, 'key', 3, ""),
		url = prop($$props, 'url', 19, () => key() && $docs().hasOwnProperty(key()) && $docs()[key()].hasOwnProperty("url") ? $docs()[key()].url : ""),
		desc = prop($$props, 'desc', 3, "");

	// If desc supplied, use it, otherwise try and get via docs store or fall back to default help description.
	let docs_desc = tag(user_derived(() => key() && $docs().hasOwnProperty(key()) && $docs()[key()].hasOwnProperty("desc") ? $docs()[key()].desc : $strings().help_desc), 'docs_desc');

	let alt = tag(user_derived(() => desc().length ? desc() : get$1(docs_desc)), 'alt');
	let title = tag(user_derived(() => get$1(alt)), 'title');
	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			var a = root$I();
			var img = only_child(a);

			template_effect(() => {
				set_attribute(a, 'href', url());
				set_attribute(a, 'title', get$1(title));
				set_attribute(a, 'data-setting-key', key());
				set_attribute(img, 'src', $urls().assets + 'img/icon/help.svg');
				set_attribute(img, 'alt', get$1(alt));
			});

			root$I.hydrate_assign_locations(a);
			append($$anchor, a);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (url()) $$render(consequent);
			}),
			'if',
			HelpButton,
			24,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Panel[FILENAME] = 'ui/components/Panel.svelte';

var root$H = add_locations(from_html(`<div class="heading"><h2> </h2> <!> <!></div>`), Panel[FILENAME], [[130, 2, [[131, 3]]]]);
var root_1$g = add_locations(from_html(`<!>  <h3> </h3>`, 1), Panel[FILENAME], [[150, 5]]);
var root_2$c = add_locations(from_html(`<h3> </h3>`), Panel[FILENAME], [[152, 5]]);
var root_3$7 = add_locations(from_html(`<div class="provider"><a href="/storage/provider" class="link"><img/> </a></div>`), Panel[FILENAME], [[159, 5, [[160, 6, [[161, 7]]]]]]);
var root_4$5 = from_html(`<!> <!> <!> <!> <!>`, 1);
var root_5$4 = from_html(`<!> <!>`, 1);
var root_6$4 = add_locations(from_html(`<div><!> <!></div>`), Panel[FILENAME], [[115, 0]]);

function Panel($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Panel);

	var $$ownership_validator = create_ownership_validator($$props);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const $defined_settings = () => (
		validate_store(defined_settings, 'defined_settings'),
		store_get(defined_settings, '$defined_settings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [ref]
	 * @property {string} [name]
	 * @property {string} [heading]
	 * @property {boolean} [defined]
	 * @property {boolean} [multi]
	 * @property {boolean} [flyout]
	 * @property {string} [toggleName]
	 * @property {boolean} [toggle]
	 * @property {boolean} [refresh]
	 * @property {any} [refreshText]
	 * @property {any} [refreshDesc]
	 * @property {boolean} [refreshing]
	 * @property {string} [helpKey]
	 * @property {string} [helpURL]
	 * @property {any} [helpDesc]
	 * @property {any} [storageProvider]
	 * @property {import("svelte").Snippet} [children]
	 * @property {string} [class]
	 * @property {function} [onclick]
	 * @property {function} [onfocusout]
	 * @property {function} [onmouseenter]
	 * @property {function} [onmouseleave]
	 * @property {function} [onmousedown]
	 * @property {function} [onCancel]
	 * @property {function} [onRefresh]
	 */
	/** @type {Props} */
	let ref = prop($$props, 'ref', 31, () => tag_proxy(proxy({}), 'ref')),
		name = prop($$props, 'name', 3, ""),
		heading = prop($$props, 'heading', 3, ""),
		defined = prop($$props, 'defined', 3, false),
		multi = prop($$props, 'multi', 3, false),
		flyout = prop($$props, 'flyout', 3, false),
		toggleName = prop($$props, 'toggleName', 3, ""),
		toggle = prop($$props, 'toggle', 15, false),
		refresh = prop($$props, 'refresh', 3, false),
		refreshText = prop($$props, 'refreshText', 19, () => $strings().refresh_title),
		refreshDesc = prop($$props, 'refreshDesc', 19, refreshText),
		refreshing = prop($$props, 'refreshing', 3, false),
		helpKey = prop($$props, 'helpKey', 3, ""),
		helpURL = prop($$props, 'helpURL', 3, ""),
		helpDesc = prop($$props, 'helpDesc', 19, () => $strings().help_desc),
		storageProvider = prop($$props, 'storageProvider', 3, null),
		classes = prop($$props, 'class', 3, ""),
		onCancel = prop($$props, 'onCancel', 19, () => ({})),
		onRefresh = prop($$props, 'onRefresh', 19, () => ({}));

	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	let locked = tag(user_derived($settingsLocked), 'locked');
	let toggleDisabled = tag(user_derived(() => $defined_settings().includes(toggleName()) || get$1(locked)), 'toggleDisabled');

	/**
	 * If appropriate, clicking the header toggles to toggle switch.
	 */
	function headingClickHandler() {
		if (toggleName() && !get$1(toggleDisabled)) {
			toggle(!toggle());
		}
	}

	/**
	 * Catch escape key and emit a custom cancel event.
	 *
	 * @param {KeyboardEvent} event
	 */
	function handleKeyup(event) {
		if (strict_equals(event.key, "Escape") && strict_equals(typeof onCancel(), "function")) {
			event.preventDefault();
			onCancel()();
		}
	}

	/**
	 * Handle refresh request, uses onRefresh callback if set.
	 */
	function handleRefresh() {
		if (strict_equals(typeof onRefresh(), "function")) {
			onRefresh()();
		}
	}

	var $$exports = { ...legacy_api() };
	var div = root_6$4();
	let classes_1;
	var node = child(div);

	{
		var consequent_2 = ($$anchor) => {
			var div_1 = root$H();
			var h2 = child(div_1);
			var text = only_child(h2, true);
			var node_1 = sibling(h2, 2);

			{
				var consequent = ($$anchor) => {
					add_svelte_meta(
						() => HelpButton($$anchor, {
							get url() {
								return helpURL();
							},

							get desc() {
								return helpDesc();
							}
						}),
						'component',
						Panel,
						133,
						4,
						{ componentTag: 'HelpButton' }
					);
				};

				var consequent_1 = ($$anchor) => {
					add_svelte_meta(
						() => HelpButton($$anchor, {
							get key() {
								return helpKey();
							},

							get desc() {
								return helpDesc();
							}
						}),
						'component',
						Panel,
						135,
						4,
						{ componentTag: 'HelpButton' }
					);
				};

				add_svelte_meta(
					() => if_block(node_1, ($$render) => {
						if (helpURL()) $$render(consequent); else if (helpKey()) $$render(consequent_1, 1);
					}),
					'if',
					Panel,
					132,
					3
				);
			}

			var node_2 = sibling(node_1, 2);

			add_svelte_meta(
				() => DefinedInWPConfig(node_2, {
					get defined() {
						return defined();
					}
				}),
				'component',
				Panel,
				137,
				3,
				{ componentTag: 'DefinedInWPConfig' }
			);
			template_effect(() => set_text(text, heading()));
			root$H.hydrate_assign_locations(div_1);
			append($$anchor, div_1);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (!multi() && heading()) $$render(consequent_2);
			}),
			'if',
			Panel,
			129,
			1
		);
	}

	var node_3 = sibling(node, 2);

	add_svelte_meta(
		() => PanelContainer(node_3, {
			get class() {
				return classes();
			},

			children: wrap_snippet(Panel, ($$anchor, $$slotProps) => {
				var fragment_2 = root_5$4();
				var node_4 = first_child(fragment_2);

				{
					var consequent_8 = ($$anchor) => {
						add_svelte_meta(
							() => PanelRow($$anchor, {
								header: true,
								children: wrap_snippet(Panel, ($$anchor, $$slotProps) => {
									var fragment_4 = root_4$5();
									var node_5 = first_child(fragment_4);

									{
										var consequent_3 = ($$anchor) => {
											var fragment_5 = root_1$g();
											var node_6 = first_child(fragment_5);

											{
												$$ownership_validator.binding('toggle', ToggleSwitch, toggle);

												add_svelte_meta(
													() => ToggleSwitch(node_6, {
														get name() {
															return toggleName();
														},

														get disabled() {
															return get$1(toggleDisabled);
														},

														get checked() {
															return toggle();
														},

														set checked($$value) {
															toggle($$value);
														},

														children: wrap_snippet(Panel, ($$anchor, $$slotProps) => {
															next();

															var text_1 = text();

															template_effect(() => set_text(text_1, heading()));
															append($$anchor, text_1);
														}),
														$$slots: { default: true }
													}),
													'component',
													Panel,
													144,
													5,
													{ componentTag: 'ToggleSwitch' }
												);
											}

											var h3 = sibling(node_6, 2);
											let classes_2;
											var text_2 = only_child(h3, true);

											template_effect(() => {
												classes_2 = set_class(h3, 1, 'toggler svelte-1sd9f5y', null, classes_2, { toggleDisabled: get$1(toggleDisabled) });
												set_text(text_2, heading());
											});

											delegated('click', h3, headingClickHandler);
											root_1$g.hydrate_assign_locations(fragment_5);
											append($$anchor, fragment_5);
										};

										var alternate = ($$anchor) => {
											var h3_1 = root_2$c();
											var text_3 = only_child(h3_1, true);

											template_effect(() => set_text(text_3, heading()));
											root_2$c.hydrate_assign_locations(h3_1);
											append($$anchor, h3_1);
										};

										add_svelte_meta(
											() => if_block(node_5, ($$render) => {
												if (toggleName()) $$render(consequent_3); else $$render(alternate, -1);
											}),
											'if',
											Panel,
											143,
											4
										);
									}

									var node_7 = sibling(node_5, 2);

									add_svelte_meta(
										() => DefinedInWPConfig(node_7, {
											get defined() {
												return defined();
											}
										}),
										'component',
										Panel,
										154,
										4,
										{ componentTag: 'DefinedInWPConfig' }
									);

									var node_8 = sibling(node_7, 2);

									{
										var consequent_4 = ($$anchor) => {
											add_svelte_meta(
												() => Button($$anchor, {
													refresh: true,
													get refreshing() {
														return refreshing();
													},

													get title() {
														return refreshDesc();
													},
													onclick: handleRefresh,
													children: wrap_snippet(Panel, ($$anchor, $$slotProps) => {
														var fragment_8 = comment();
														var node_9 = first_child(fragment_8);

														html(node_9, refreshText, void 0, void 0, void 0, void 0, [Panel[FILENAME], 156, 78]);
														append($$anchor, fragment_8);
													}),
													$$slots: { default: true }
												}),
												'component',
												Panel,
												156,
												5,
												{ componentTag: 'Button' }
											);
										};

										add_svelte_meta(
											() => if_block(node_8, ($$render) => {
												if (refresh()) $$render(consequent_4);
											}),
											'if',
											Panel,
											155,
											4
										);
									}

									var node_10 = sibling(node_8, 2);

									{
										var consequent_5 = ($$anchor) => {
											var div_2 = root_3$7();
											var a = child(div_2);
											var img = child(a);
											var text_4 = sibling(img);

											reset(a);
											action(a, ($$node) => link?.($$node));
											reset(div_2);

											template_effect(() => {
												set_attribute(img, 'src', storageProvider().link_icon);
												set_attribute(img, 'alt', storageProvider().icon_desc);
												set_text(text_4, ` ${storageProvider().provider_service_name ?? ''}`);
											});

											root_3$7.hydrate_assign_locations(div_2);
											append($$anchor, div_2);
										};

										add_svelte_meta(
											() => if_block(node_10, ($$render) => {
												if (storageProvider()) $$render(consequent_5);
											}),
											'if',
											Panel,
											158,
											4
										);
									}

									var node_11 = sibling(node_10, 2);

									{
										var consequent_6 = ($$anchor) => {
											add_svelte_meta(
												() => HelpButton($$anchor, {
													get url() {
														return helpURL();
													},

													get desc() {
														return helpDesc();
													}
												}),
												'component',
												Panel,
												167,
												5,
												{ componentTag: 'HelpButton' }
											);
										};

										var consequent_7 = ($$anchor) => {
											add_svelte_meta(
												() => HelpButton($$anchor, {
													get key() {
														return helpKey();
													},

													get desc() {
														return helpDesc();
													}
												}),
												'component',
												Panel,
												169,
												5,
												{ componentTag: 'HelpButton' }
											);
										};

										add_svelte_meta(
											() => if_block(node_11, ($$render) => {
												if (helpURL()) $$render(consequent_6); else if (helpKey()) $$render(consequent_7, 1);
											}),
											'if',
											Panel,
											166,
											4
										);
									}

									append($$anchor, fragment_4);
								}),
								$$slots: { default: true }
							}),
							'component',
							Panel,
							142,
							3,
							{ componentTag: 'PanelRow' }
						);
					};

					add_svelte_meta(
						() => if_block(node_4, ($$render) => {
							if (multi() && heading()) $$render(consequent_8);
						}),
						'if',
						Panel,
						141,
						2
					);
				}

				var node_12 = sibling(node_4, 2);

				add_svelte_meta(() => snippet(node_12, () => $$props.children ?? noop), 'render', Panel, 174, 2, { snippetName: 'children' });
				append($$anchor, fragment_2);
			}),
			$$slots: { default: true }
		}),
		'component',
		Panel,
		140,
		1,
		{ componentTag: 'PanelContainer' }
	);
	bind_this(div, ($$value) => ref($$value), () => ref());
	template_effect(() => classes_1 = set_class(div, 1, `panel ${name() ?? ''}`, 'svelte-1sd9f5y', classes_1, { multi: multi(), flyout: flyout(), locked: get$1(locked) }));

	delegated('focusout', div, function (...$$args) {
		apply(() => $$props.onfocusout, this, $$args, Panel, [122, 2]);
	});

	event('mouseenter', div, function (...$$args) {
		apply(() => $$props.onmouseenter, this, $$args, Panel, [123, 2]);
	});

	event('mouseleave', div, function (...$$args) {
		apply(() => $$props.onmouseleave, this, $$args, Panel, [124, 2]);
	});

	delegated('mousedown', div, function (...$$args) {
		apply(() => $$props.onmousedown, this, $$args, Panel, [125, 2]);
	});

	delegated('click', div, function (...$$args) {
		apply(() => $$props.onclick, this, $$args, Panel, [126, 2]);
	});

	delegated('keyup', div, handleKeyup);
	transition(3, div, () => fade, () => ({ duration: flyout() ? 200 : 0 }));
	root_6$4.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['focusout', 'mousedown', 'click', 'keyup']);

StorageSettingsHeadingRow[FILENAME] = 'ui/components/StorageSettingsHeadingRow.svelte';

var root$G = add_locations(from_html(`<img class="svelte-oic18e"/> <div class="provider-details svelte-oic18e"><h3 class="svelte-oic18e"> </h3> <p class="console-details svelte-oic18e"><a class="console svelte-oic18e" target="_blank"> </a> <span class="region svelte-oic18e"> </span></p></div> <!>`, 1), StorageSettingsHeadingRow[FILENAME], [[24, 1], [25, 1, [[26, 2], [27, 2, [[28, 3], [29, 3]]]]]]);

function StorageSettingsHeadingRow($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, StorageSettingsHeadingRow);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $region_name = () => (
		validate_store(region_name, 'region_name'),
		store_get(region_name, '$region_name', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => PanelRow($$anchor, {
			header: true,
			gradient: true,
			get class() {
				return `storage ${$storage_provider().provider_key_name ?? ''}`;
			},

			children: wrap_snippet(StorageSettingsHeadingRow, ($$anchor, $$slotProps) => {
				var fragment_1 = root$G();
				var img = first_child(fragment_1);
				var div = sibling(img, 2);
				var h3 = child(div);
				var text$1 = only_child(h3, true);
				var p = sibling(h3, 2);
				var a = child(p);
				var text_1 = only_child(a, true);
				var span = sibling(a, 2);
				var text_2 = only_child(span, true);

				reset(p);
				reset(div);

				var node = sibling(div, 2);

				add_svelte_meta(
					() => Button(node, {
						outline: true,
						onclick: () => push('/storage/provider'),
						get title() {
							return $strings().edit_storage_provider;
						},

						get disabled() {
							return $settingsLocked();
						},

						children: wrap_snippet(StorageSettingsHeadingRow, ($$anchor, $$slotProps) => {
							next();

							var text_3 = text();

							template_effect(() => set_text(text_3, $strings().edit));
							append($$anchor, text_3);
						}),
						$$slots: { default: true }
					}),
					'component',
					StorageSettingsHeadingRow,
					32,
					1,
					{ componentTag: 'Button' }
				);

				template_effect(() => {
					set_attribute(img, 'src', $storage_provider().icon);
					set_attribute(img, 'alt', $storage_provider().provider_service_name);
					set_text(text$1, $storage_provider().provider_service_name);
					set_attribute(a, 'href', $urls().storage_provider_console_url);
					set_attribute(a, 'title', $strings().view_provider_console);
					set_text(text_1, $settings().bucket);
					set_attribute(span, 'title', $settings().region);
					set_text(text_2, $region_name());
				});

				root$G.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		StorageSettingsHeadingRow,
		23,
		0,
		{ componentTag: 'PanelRow' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

/**
 * Return a promise that resolves after a minimum amount of time has elapsed.
 *
 * @param {number} start   Timestamp of when the action started.
 * @param {number} minTime Minimum amount of time to delay in milliseconds.
 *
 * @return {Promise}
 */
function delayMin( start, minTime ) {
	let elapsed = Date.now() - start;
	return new Promise( ( resolve ) => setTimeout( resolve, minTime - elapsed ) );
}

CheckAgain[FILENAME] = 'ui/components/CheckAgain.svelte';

var root$F = add_locations(from_html(`<div class="check-again svelte-qs7gng"><!> <span class="last-update"> </span></div>`), CheckAgain[FILENAME], [[42, 0, [[52, 1]]]]);

function CheckAgain($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, CheckAgain);

	const $revalidatingSettings = () => (
		validate_store(revalidatingSettings, 'revalidatingSettings'),
		store_get(revalidatingSettings, '$revalidatingSettings', $$stores)
	);

	const $settings_validation = () => (
		validate_store(settings_validation, 'settings_validation'),
		store_get(settings_validation, '$settings_validation', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [section]
	 */
	/** @type {Props} */
	let section = prop($$props, 'section', 3, "");

	let refreshing = tag(user_derived($revalidatingSettings), 'refreshing');
	let datetime = tag(user_derived(() => new Date($settings_validation()[section()].timestamp * 1000).toString()), 'datetime');

	/**
	 * Calls the API to revalidate settings.
	 */
	async function revalidate() {
		let start = Date.now();
		let params = { revalidateSettings: true, section: section() };

		set(refreshing, true);

		let json = (await track_reactivity_loss(api.get("state", params)))();

		(await track_reactivity_loss(delayMin(start, 1000)))();
		appState.updateState(json);
		set(refreshing, false);
	}

	var $$exports = { ...legacy_api() };
	var div = root$F();
	var node = child(div);

	{
		var consequent = ($$anchor) => {
			add_svelte_meta(
				() => Button($$anchor, {
					refresh: true,
					get refreshing() {
						return get$1(refreshing);
					},

					get title() {
						return $strings().check_again_desc;
					},
					onclick: revalidate,
					children: wrap_snippet(CheckAgain, ($$anchor, $$slotProps) => {
						next();

						var text$1 = text();

						template_effect(() => set_text(text$1, $strings().check_again_title));
						append($$anchor, text$1);
					}),
					$$slots: { default: true }
				}),
				'component',
				CheckAgain,
				44,
				2,
				{ componentTag: 'Button' }
			);
		};

		var alternate = ($$anchor) => {
			add_svelte_meta(
				() => Button($$anchor, {
					refresh: true,
					get refreshing() {
						return get$1(refreshing);
					},

					get title() {
						return $strings().check_again_desc;
					},

					children: wrap_snippet(CheckAgain, ($$anchor, $$slotProps) => {
						next();

						var text_1 = text();

						template_effect(() => set_text(text_1, $strings().check_again_active));
						append($$anchor, text_1);
					}),
					$$slots: { default: true }
				}),
				'component',
				CheckAgain,
				48,
				2,
				{ componentTag: 'Button' }
			);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (!get$1(refreshing)) $$render(consequent); else $$render(alternate, -1);
			}),
			'if',
			CheckAgain,
			43,
			1
		);
	}

	var span = sibling(node, 2);
	var text_2 = only_child(span, true);

	template_effect(() => {
		set_attribute(span, 'title', get$1(datetime));
		set_text(text_2, $settings_validation()[section()].last_update);
	});

	root$F.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SettingsValidationStatusRow[FILENAME] = 'ui/components/SettingsValidationStatusRow.svelte';

var root$E = add_locations(from_html(`<div><div class="content in-panel"><div class="icon type in-panel"><img class="icon type"/></div> <div class="body"></div> <!></div></div>`), SettingsValidationStatusRow[FILENAME], [[26, 0, [[33, 1, [[34, 2, [[35, 3]]], [38, 2]]]]]]);

function SettingsValidationStatusRow($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SettingsValidationStatusRow);

	const $settings_validation = () => (
		validate_store(settings_validation, 'settings_validation'),
		store_get(settings_validation, '$settings_validation', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [section]
	 */
	/** @type {Props} */
	let section = prop($$props, 'section', 3, "");

	let success = tag(user_derived(() => strict_equals($settings_validation()[section()].type, "success")), 'success');
	let warning = tag(user_derived(() => strict_equals($settings_validation()[section()].type, "warning")), 'warning');
	let error = tag(user_derived(() => strict_equals($settings_validation()[section()].type, "error")), 'error');
	let info = tag(user_derived(() => strict_equals($settings_validation()[section()].type, "info")), 'info');
	let type = tag(user_derived(() => $settings_validation()[section()].type), 'type');
	let message = tag(user_derived(() => "<p>" + $settings_validation()[section()].message + "</p>"), 'message');
	let iconURL = tag(user_derived(() => $urls().assets + "img/icon/notification-" + $settings_validation()[section()].type + ".svg"), 'iconURL');
	var $$exports = { ...legacy_api() };
	var div = root$E();
	let classes;
	var div_1 = child(div);
	var div_2 = child(div_1);
	var img = only_child(div_2);
	var div_3 = sibling(div_2, 2);

	html(div_3, () => get$1(message), true, void 0, void 0, void 0, [SettingsValidationStatusRow[FILENAME], 39, 3]);

	var node = sibling(div_3, 2);

	add_svelte_meta(
		() => CheckAgain(node, {
			get section() {
				return section();
			}
		}),
		'component',
		SettingsValidationStatusRow,
		42,
		2,
		{ componentTag: 'CheckAgain' }
	);

	template_effect(() => {
		classes = set_class(div, 1, `notification in-panel multiline ${section() ?? ''}`, null, classes, {
			success: get$1(success),
			warning: get$1(warning),
			error: get$1(error),
			info: get$1(info)
		});

		set_attribute(img, 'src', get$1(iconURL));
		set_attribute(img, 'alt', `${get$1(type) ?? ''} icon`);
	});

	root$E.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SettingNotifications[FILENAME] = 'ui/components/SettingNotifications.svelte';

var root$D = add_locations(from_html(`<p></p>`), SettingNotifications[FILENAME], [[51, 3]]);

function SettingNotifications($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SettingNotifications);

	const $settings_notifications = () => (
		validate_store(settings_notifications, 'settings_notifications'),
		store_get(settings_notifications, '$settings_notifications', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * Compares two notification objects to sort them into a preferred order.
	 *
	 * Order should be errors, then warnings and finally anything else alphabetically by type.
	 * As these (inline) notifications are typically displayed under a setting,
	 * this ensures the most important notifications are nearest the control.
	 *
	 * @param {Object} a
	 * @param {Object} b
	 *
	 * @return {number}
	 */
	function compareNotificationTypes(a, b) {
		// Sort errors to the top.
		if (strict_equals(a.type, "error") && strict_equals(b.type, "error", false)) {
			return -1;
		}

		if (strict_equals(b.type, "error") && strict_equals(a.type, "error", false)) {
			return 1;
		}

		// Next sort warnings.
		if (strict_equals(a.type, "warning") && strict_equals(b.type, "warning", false)) {
			return -1;
		}

		if (strict_equals(b.type, "warning") && strict_equals(a.type, "warning", false)) {
			return 1;
		}

		// Anything else, just sort by type for stability.
		if (a.type < b.type) {
			return -1;
		}

		if (b.type < a.type) {
			return 1;
		}

		return 0;
	}

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			var fragment_1 = comment();
			var node_1 = first_child(fragment_1);

			add_svelte_meta(
				() => each(
					node_1,
					1,
					() => [
						...$settings_notifications().get($$props.settingKey).values()
					].sort(compareNotificationTypes),
					(notification) => notification,
					($$anchor, notification) => {
						add_svelte_meta(
							() => Notification($$anchor, {
								get notification() {
									return get$1(notification);
								},

								children: wrap_snippet(SettingNotifications, ($$anchor, $$slotProps) => {
									var p = root$D();

									html(p, () => get$1(notification).message, true, void 0, void 0, void 0, [SettingNotifications[FILENAME], 51, 6]);
									reset(p);
									root$D.hydrate_assign_locations(p);
									append($$anchor, p);
								}),
								$$slots: { default: true }
							}),
							'component',
							SettingNotifications,
							50,
							2,
							{ componentTag: 'Notification' }
						);
					}
				),
				'each',
				SettingNotifications,
				49,
				1
			);

			append($$anchor, fragment_1);
		};

		var d = user_derived(() => $settings_notifications().has($$props.settingKey));

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(d)) $$render(consequent);
			}),
			'if',
			SettingNotifications,
			48,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SettingsPanelOption[FILENAME] = 'ui/components/SettingsPanelOption.svelte';

var root$C = add_locations(from_html(`<!>  <h4> </h4>`, 1), SettingsPanelOption[FILENAME], [[119, 3]]);
var root_1$f = add_locations(from_html(`<h4> </h4>`), SettingsPanelOption[FILENAME], [[121, 3]]);
var root_2$b = from_html(`<!> <!>`, 1);
var root_3$6 = add_locations(from_html(`<p></p>`), SettingsPanelOption[FILENAME], [[126, 2]]);
var root_4$4 = add_locations(from_html(`<input type="text" minlength="1" size="10"/> <label> </label>`, 1), SettingsPanelOption[FILENAME], [[130, 3], [143, 3]]);
var root_5$3 = add_locations(from_html(`<p class="input-error"> </p>`), SettingsPanelOption[FILENAME], [[148, 3]]);
var root_6$3 = from_html(`<!> <!>`, 1);
var root_7$3 = add_locations(from_html(`<div><!> <!> <!> <!> <!> <!></div>`), SettingsPanelOption[FILENAME], [[110, 0]]);

function SettingsPanelOption($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SettingsPanelOption);

	var $$ownership_validator = create_ownership_validator($$props);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const $definedSettings = () => (
		validate_store(definedSettings(), 'definedSettings'),
		store_get(definedSettings(), '$definedSettings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [heading]
	 * @property {string} [description]
	 * @property {string} [placeholder]
	 * @property {boolean} [nested]
	 * @property {boolean} [first]
	 * @property {string} [toggleName]
	 * @property {boolean} [toggle]
	 * @property {string} [textName]
	 * @property {string} [text]
	 * @property {boolean} [alwaysShowText]
	 * @property {any} [definedSettings]
	 * @property {any} [validator] - Optional validator function.
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let heading = prop($$props, 'heading', 3, ""),
		description = prop($$props, 'description', 3, ""),
		placeholder = prop($$props, 'placeholder', 3, ""),
		nested = prop($$props, 'nested', 3, false),
		first = prop($$props, 'first', 3, false),
		toggleName = prop($$props, 'toggleName', 3, ""),
		toggle = prop($$props, 'toggle', 15, false),
		textName = prop($$props, 'textName', 3, ""),
		text$1 = prop($$props, 'text', 15, ""),
		alwaysShowText = prop($$props, 'alwaysShowText', 3, false),
		definedSettings = prop($$props, 'definedSettings', 3, defined_settings),
		validator = prop($$props, 'validator', 3, (textValue) => "");

	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	let textDirty = tag(state(false), 'textDirty');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	let locked = tag(user_derived($settingsLocked), 'locked');
	let toggleDisabled = tag(user_derived(() => $definedSettings().includes(toggleName()) || get$1(locked)), 'toggleDisabled');
	let textDisabled = tag(user_derived(() => $definedSettings().includes(textName()) || get$1(locked)), 'textDisabled');
	let input = tag(user_derived(() => (toggleName() && toggle() || !toggleName() || alwaysShowText()) && textName()), 'input');
	let headingName = tag(user_derived(() => get$1(input) ? textName() + "-heading" : toggleName()), 'headingName');

	/**
	 * Validate the text if validator function supplied.
	 *
	 * @param {string} text
	 * @param {bool} toggle
	 *
	 * @return {string}
	 */
	function validateText(text, toggle) {
		let message = "";

		if (strict_equals(validator(), undefined, false) && toggle && !get$1(textDisabled)) {
			message = validator()(text);
		}

		return message;
	}

	function onTextInput() {
		set(textDirty, true);
	}

	let validationError = tag(user_derived(() => validateText(text$1(), toggle())), 'validationError');

	/**
	 * Keep validationErrors store up to date as validationError changes.
	 */
	user_effect(() => {
		validationErrors.update((_validationErrors) => {
			if (_validationErrors.has(textName()) && strict_equals(get$1(validationError), "")) {
				_validationErrors.delete(textName());
			} else if (strict_equals(get$1(validationError), "", false)) {
				_validationErrors.set(textName(), get$1(validationError));
			}

			return _validationErrors;
		});
	});

	/**
	 * If appropriate, clicking the header toggles to toggle switch.
	 */
	function headingClickHandler() {
		if (toggleName() && !get$1(toggleDisabled)) {
			toggle(!toggle());
		}
	}

	var $$exports = { ...legacy_api() };
	var div = root_7$3();
	let classes;
	var node = child(div);

	add_svelte_meta(
		() => PanelRow(node, {
			class: 'option',
			children: wrap_snippet(SettingsPanelOption, ($$anchor, $$slotProps) => {
				var fragment = root_2$b();
				var node_1 = first_child(fragment);

				{
					var consequent = ($$anchor) => {
						var fragment_1 = root$C();
						var node_2 = first_child(fragment_1);

						{
							$$ownership_validator.binding('toggle', ToggleSwitch, toggle);

							add_svelte_meta(
								() => ToggleSwitch(node_2, {
									get name() {
										return toggleName();
									},

									get disabled() {
										return get$1(toggleDisabled);
									},

									get checked() {
										return toggle();
									},

									set checked($$value) {
										toggle($$value);
									},

									children: wrap_snippet(SettingsPanelOption, ($$anchor, $$slotProps) => {
										next();

										var text_1 = text();

										template_effect(() => set_text(text_1, heading()));
										append($$anchor, text_1);
									}),
									$$slots: { default: true }
								}),
								'component',
								SettingsPanelOption,
								113,
								3,
								{ componentTag: 'ToggleSwitch' }
							);
						}

						var h4 = sibling(node_2, 2);
						let classes_1;
						var text_2 = only_child(h4, true);

						template_effect(() => {
							set_attribute(h4, 'id', get$1(headingName));
							classes_1 = set_class(h4, 1, 'toggler svelte-oeg51s', null, classes_1, { toggleDisabled: get$1(toggleDisabled) });
							set_text(text_2, heading());
						});

						delegated('click', h4, headingClickHandler);
						root$C.hydrate_assign_locations(fragment_1);
						append($$anchor, fragment_1);
					};

					var alternate = ($$anchor) => {
						var h4_1 = root_1$f();
						var text_3 = only_child(h4_1, true);

						template_effect(() => {
							set_attribute(h4_1, 'id', get$1(headingName));
							set_text(text_3, heading());
						});

						root_1$f.hydrate_assign_locations(h4_1);
						append($$anchor, h4_1);
					};

					add_svelte_meta(
						() => if_block(node_1, ($$render) => {
							if (toggleName()) $$render(consequent); else $$render(alternate, -1);
						}),
						'if',
						SettingsPanelOption,
						112,
						2
					);
				}

				var node_3 = sibling(node_1, 2);

				{
					let $0 = user_derived(() => $definedSettings().includes(toggleName()) || get$1(input) && $definedSettings().includes(textName()));

					add_svelte_meta(
						() => DefinedInWPConfig(node_3, {
							get defined() {
								return get$1($0);
							}
						}),
						'component',
						SettingsPanelOption,
						123,
						2,
						{ componentTag: 'DefinedInWPConfig' }
					);
				}

				append($$anchor, fragment);
			}),
			$$slots: { default: true }
		}),
		'component',
		SettingsPanelOption,
		111,
		1,
		{ componentTag: 'PanelRow' }
	);

	var node_4 = sibling(node, 2);

	add_svelte_meta(
		() => PanelRow(node_4, {
			class: 'desc',
			children: wrap_snippet(SettingsPanelOption, ($$anchor, $$slotProps) => {
				var p = root_3$6();

				html(p, description, true, void 0, void 0, void 0, [SettingsPanelOption[FILENAME], 126, 5]);
				reset(p);
				root_3$6.hydrate_assign_locations(p);
				append($$anchor, p);
			}),
			$$slots: { default: true }
		}),
		'component',
		SettingsPanelOption,
		125,
		1,
		{ componentTag: 'PanelRow' }
	);

	var node_5 = sibling(node_4, 2);

	{
		var consequent_2 = ($$anchor) => {
			var fragment_3 = root_6$3();
			var node_6 = first_child(fragment_3);

			add_svelte_meta(
				() => PanelRow(node_6, {
					class: 'input',
					children: wrap_snippet(SettingsPanelOption, ($$anchor, $$slotProps) => {
						var fragment_4 = root_4$4();
						var input_1 = first_child(fragment_4);

						remove_input_defaults(input_1);

						let classes_2;
						var label = sibling(input_1, 2);
						var text_4 = only_child(label, true);

						template_effect(() => {
							set_attribute(input_1, 'id', textName());
							set_attribute(input_1, 'name', textName());
							set_attribute(input_1, 'placeholder', placeholder());
							input_1.disabled = get$1(textDisabled);
							set_attribute(input_1, 'aria-labelledby', get$1(headingName));
							classes_2 = set_class(input_1, 1, '', null, classes_2, { disabled: get$1(textDisabled) });
							set_attribute(label, 'for', textName());
							set_text(text_4, heading());
						});

						delegated('input', input_1, onTextInput);

						bind_value(
							input_1,
							function get() {
								return text$1();
							},
							function set($$value) {
								text$1($$value);
							}
						);

						root_4$4.hydrate_assign_locations(fragment_4);
						append($$anchor, fragment_4);
					}),
					$$slots: { default: true }
				}),
				'component',
				SettingsPanelOption,
				129,
				2,
				{ componentTag: 'PanelRow' }
			);

			var node_7 = sibling(node_6, 2);

			{
				var consequent_1 = ($$anchor) => {
					var p_1 = root_5$3();
					var text_5 = only_child(p_1, true);

					template_effect(() => set_text(text_5, get$1(validationError)));
					transition(3, p_1, () => slide);
					root_5$3.hydrate_assign_locations(p_1);
					append($$anchor, p_1);
				};

				add_svelte_meta(
					() => if_block(node_7, ($$render) => {
						if (get$1(validationError) && get$1(textDirty)) $$render(consequent_1);
					}),
					'if',
					SettingsPanelOption,
					147,
					2
				);
			}

			append($$anchor, fragment_3);
		};

		add_svelte_meta(
			() => if_block(node_5, ($$render) => {
				if (get$1(input)) $$render(consequent_2);
			}),
			'if',
			SettingsPanelOption,
			128,
			1
		);
	}

	var node_8 = sibling(node_5, 2);

	{
		var consequent_3 = ($$anchor) => {
			add_svelte_meta(
				() => SettingNotifications($$anchor, {
					get settingKey() {
						return toggleName();
					}
				}),
				'component',
				SettingsPanelOption,
				153,
				2,
				{ componentTag: 'SettingNotifications' }
			);
		};

		add_svelte_meta(
			() => if_block(node_8, ($$render) => {
				if (toggleName()) $$render(consequent_3);
			}),
			'if',
			SettingsPanelOption,
			152,
			1
		);
	}

	var node_9 = sibling(node_8, 2);

	{
		var consequent_4 = ($$anchor) => {
			add_svelte_meta(
				() => SettingNotifications($$anchor, {
					get settingKey() {
						return textName();
					}
				}),
				'component',
				SettingsPanelOption,
				157,
				2,
				{ componentTag: 'SettingNotifications' }
			);
		};

		add_svelte_meta(
			() => if_block(node_9, ($$render) => {
				if (textName()) $$render(consequent_4);
			}),
			'if',
			SettingsPanelOption,
			156,
			1
		);
	}

	var node_10 = sibling(node_9, 2);

	add_svelte_meta(() => snippet(node_10, () => $$props.children ?? noop), 'render', SettingsPanelOption, 160, 1, { snippetName: 'children' });
	template_effect(() => classes = set_class(div, 1, 'setting', null, classes, { nested: nested(), first: first() }));
	root_7$3.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click', 'input']);

StorageSettingsPanel[FILENAME] = 'ui/components/StorageSettingsPanel.svelte';

var root$B = from_html(`<!> <!> <!> <!> <!> <!> <!>`, 1);

function StorageSettingsPanel($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, StorageSettingsPanel);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	var $$exports = { ...legacy_api() };

	init();

	add_svelte_meta(
		() => Panel($$anchor, {
			name: 'settings',
			get heading() {
				return $strings().storage_settings_title;
			},
			helpKey: 'storage-provider',
			children: wrap_snippet(StorageSettingsPanel, ($$anchor, $$slotProps) => {
				var fragment_1 = root$B();
				var node = first_child(fragment_1);

				add_svelte_meta(() => StorageSettingsHeadingRow(node, {}), 'component', StorageSettingsPanel, 11, 1, { componentTag: 'StorageSettingsHeadingRow' });

				var node_1 = sibling(node, 2);

				add_svelte_meta(() => SettingsValidationStatusRow(node_1, { section: 'storage' }), 'component', StorageSettingsPanel, 12, 1, { componentTag: 'SettingsValidationStatusRow' });

				var node_2 = sibling(node_1, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_2, {
						get heading() {
							return $strings().copy_files_to_bucket;
						},

						get description() {
							return $strings().copy_files_to_bucket_desc;
						},
						toggleName: 'copy-to-s3',
						get toggle() {
							return $settings()["copy-to-s3"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["copy-to-s3"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					StorageSettingsPanel,
					13,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				var node_3 = sibling(node_2, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_3, {
						get heading() {
							return $strings().remove_local_file;
						},

						get description() {
							return $strings().remove_local_file_desc;
						},
						toggleName: 'remove-local-file',
						get toggle() {
							return $settings()["remove-local-file"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["remove-local-file"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					StorageSettingsPanel,
					19,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				var node_4 = sibling(node_3, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_4, {
						get heading() {
							return $strings().path;
						},

						get description() {
							return $strings().path_desc;
						},
						toggleName: 'enable-object-prefix',
						textName: 'object-prefix',
						get toggle() {
							return $settings()["enable-object-prefix"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["enable-object-prefix"] = $$value, untrack($settings));
						},

						get text() {
							return $settings()["object-prefix"];
						},

						set text($$value) {
							store_mutate(settings, untrack($settings)["object-prefix"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					StorageSettingsPanel,
					26,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				var node_5 = sibling(node_4, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_5, {
						get heading() {
							return $strings().year_month;
						},

						get description() {
							return $strings().year_month_desc;
						},
						toggleName: 'use-yearmonth-folders',
						get toggle() {
							return $settings()["use-yearmonth-folders"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["use-yearmonth-folders"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					StorageSettingsPanel,
					34,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				var node_6 = sibling(node_5, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_6, {
						get heading() {
							return $strings().object_versioning;
						},

						get description() {
							return $strings().object_versioning_desc;
						},
						toggleName: 'object-versioning',
						get toggle() {
							return $settings()["object-versioning"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["object-versioning"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					StorageSettingsPanel,
					41,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		StorageSettingsPanel,
		10,
		0,
		{ componentTag: 'Panel' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

StorageSettingsSubPage[FILENAME] = 'ui/components/StorageSettingsSubPage.svelte';

function StorageSettingsSubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, StorageSettingsSubPage);

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => SubPage($$anchor, {
			name: 'storage-settings',
			children: wrap_snippet(StorageSettingsSubPage, ($$anchor, $$slotProps) => {
				add_svelte_meta(() => StorageSettingsPanel($$anchor, {}), 'component', StorageSettingsSubPage, 7, 1, { componentTag: 'StorageSettingsPanel' });
			}),
			$$slots: { default: true }
		}),
		'component',
		StorageSettingsSubPage,
		6,
		0,
		{ componentTag: 'SubPage' }
	);

	return pop($$exports);
}

DeliverySettingsHeadingRow[FILENAME] = 'ui/components/DeliverySettingsHeadingRow.svelte';

var root$A = add_locations(from_html(`<img class="svelte-1azw2tb"/> <div class="provider-details svelte-1azw2tb"><h3 class="svelte-1azw2tb"> </h3> <p class="console-details svelte-1azw2tb"><a class="console svelte-1azw2tb" target="_blank"> </a></p></div> <!>`, 1), DeliverySettingsHeadingRow[FILENAME], [[27, 1], [28, 1, [[29, 2], [30, 2, [[31, 3]]]]]]);

function DeliverySettingsHeadingRow($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, DeliverySettingsHeadingRow);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const $delivery_provider = () => (
		validate_store(delivery_provider, 'delivery_provider'),
		store_get(delivery_provider, '$delivery_provider', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	let providerType = tag(user_derived(() => strict_equals($settings()["delivery-provider"], "storage") ? "storage" : "delivery"), 'providerType');

	let providerKey = tag(
		user_derived(() => strict_equals(get$1(providerType), "storage")
			? $storage_provider().provider_key_name
			: $delivery_provider().provider_key_name),
		'providerKey'
	);

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => PanelRow($$anchor, {
			header: true,
			gradient: true,
			get class() {
				return `delivery ${get$1(providerType) ?? ''} ${get$1(providerKey) ?? ''}`;
			},

			children: wrap_snippet(DeliverySettingsHeadingRow, ($$anchor, $$slotProps) => {
				var fragment_1 = root$A();
				var img = first_child(fragment_1);
				var div = sibling(img, 2);
				var h3 = child(div);
				var text$1 = only_child(h3, true);
				var p = sibling(h3, 2);
				var a = child(p);
				var text_1 = only_child(a, true);

				reset(p);
				reset(div);

				var node = sibling(div, 2);

				add_svelte_meta(
					() => Button(node, {
						outline: true,
						onclick: () => push('/delivery/provider'),
						get title() {
							return $strings().edit_delivery_provider;
						},

						get disabled() {
							return $settingsLocked();
						},

						children: wrap_snippet(DeliverySettingsHeadingRow, ($$anchor, $$slotProps) => {
							next();

							var text_2 = text();

							template_effect(() => set_text(text_2, $strings().edit));
							append($$anchor, text_2);
						}),
						$$slots: { default: true }
					}),
					'component',
					DeliverySettingsHeadingRow,
					34,
					1,
					{ componentTag: 'Button' }
				);

				template_effect(() => {
					set_attribute(img, 'src', $delivery_provider().icon);
					set_attribute(img, 'alt', $delivery_provider().provider_service_name);
					set_text(text$1, $delivery_provider().provider_service_name);
					set_attribute(a, 'href', $urls().delivery_provider_console_url);
					set_attribute(a, 'title', $strings().view_provider_console);
					set_text(text_1, $delivery_provider().console_title);
				});

				root$A.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		DeliverySettingsHeadingRow,
		26,
		0,
		{ componentTag: 'PanelRow' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

DeliverySettingsPanel[FILENAME] = 'ui/components/DeliverySettingsPanel.svelte';

var root$z = from_html(`<!> <!> <!>`, 1);
var root_1$e = from_html(`<!> <!>`, 1);
var root_2$a = from_html(`<!> <!> <!> <!> <!>`, 1);

function DeliverySettingsPanel($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, DeliverySettingsPanel);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $delivery_provider = () => (
		validate_store(delivery_provider, 'delivery_provider'),
		store_get(delivery_provider, '$delivery_provider', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * Potentially returns a reason that the provided domain name is invalid.
	 *
	 * @param {string} domain
	 *
	 * @return {string}
	 */
	function domainValidator(domain) {
		const domainPattern = /[^a-z0-9.-]/;
		let message = "";

		if (strict_equals(domain.trim().length, 0)) {
			message = $strings().domain_blank;
		} else if (strict_equals(true, domainPattern.test(domain))) {
			message = $strings().domain_invalid_content;
		} else if (domain.length < 3) {
			message = $strings().domain_too_short;
		}

		return message;
	}

	var $$exports = { ...legacy_api() };

	init();

	add_svelte_meta(
		() => Panel($$anchor, {
			name: 'settings',
			get heading() {
				return $strings().delivery_settings_title;
			},
			helpKey: 'delivery-provider',
			children: wrap_snippet(DeliverySettingsPanel, ($$anchor, $$slotProps) => {
				var fragment_1 = root_2$a();
				var node = first_child(fragment_1);

				add_svelte_meta(() => DeliverySettingsHeadingRow(node, {}), 'component', DeliverySettingsPanel, 34, 1, { componentTag: 'DeliverySettingsHeadingRow' });

				var node_1 = sibling(node, 2);

				add_svelte_meta(() => SettingsValidationStatusRow(node_1, { section: 'delivery' }), 'component', DeliverySettingsPanel, 35, 1, { componentTag: 'SettingsValidationStatusRow' });

				var node_2 = sibling(node_1, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_2, {
						get heading() {
							return $strings().rewrite_media_urls;
						},

						get description() {
							return $delivery_provider().rewrite_media_urls_desc;
						},
						toggleName: 'serve-from-s3',
						get toggle() {
							return $settings()["serve-from-s3"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["serve-from-s3"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					DeliverySettingsPanel,
					36,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				var node_3 = sibling(node_2, 2);

				{
					var consequent_2 = ($$anchor) => {
						var fragment_2 = root_1$e();
						var node_4 = first_child(fragment_2);

						add_svelte_meta(
							() => SettingsPanelOption(node_4, {
								get heading() {
									return $strings().delivery_domain;
								},

								get description() {
									return $delivery_provider().delivery_domain_desc;
								},
								toggleName: 'enable-delivery-domain',
								textName: 'delivery-domain',
								validator: domainValidator,
								get toggle() {
									return $settings()["enable-delivery-domain"];
								},

								set toggle($$value) {
									store_mutate(settings, untrack($settings)["enable-delivery-domain"] = $$value, untrack($settings));
								},

								get text() {
									return $settings()["delivery-domain"];
								},

								set text($$value) {
									store_mutate(settings, untrack($settings)["delivery-domain"] = $$value, untrack($settings));
								},
								$$legacy: true
							}),
							'component',
							DeliverySettingsPanel,
							44,
							2,
							{ componentTag: 'SettingsPanelOption' }
						);

						var node_5 = sibling(node_4, 2);

						{
							var consequent_1 = ($$anchor) => {
								add_svelte_meta(
									() => SettingsPanelOption($$anchor, {
										get heading() {
											return $delivery_provider().signed_urls_option_name;
										},

										get description() {
											return $delivery_provider().signed_urls_option_description;
										},
										toggleName: 'enable-signed-urls',
										get toggle() {
											return $settings()["enable-signed-urls"];
										},

										set toggle($$value) {
											store_mutate(settings, untrack($settings)["enable-signed-urls"] = $$value, untrack($settings));
										},

										children: wrap_snippet(DeliverySettingsPanel, ($$anchor, $$slotProps) => {
											var fragment_4 = comment();
											var node_6 = first_child(fragment_4);

											{
												var consequent = ($$anchor) => {
													var fragment_5 = root$z();
													var node_7 = first_child(fragment_5);

													add_svelte_meta(
														() => SettingsPanelOption(node_7, {
															get heading() {
																return $delivery_provider().signed_urls_key_id_name;
															},

															get description() {
																return $delivery_provider().signed_urls_key_id_description;
															},
															textName: 'signed-urls-key-id',
															nested: true,
															first: true,
															get text() {
																return $settings()["signed-urls-key-id"];
															},

															set text($$value) {
																store_mutate(settings, untrack($settings)["signed-urls-key-id"] = $$value, untrack($settings));
															},
															$$legacy: true
														}),
														'component',
														DeliverySettingsPanel,
														62,
														5,
														{ componentTag: 'SettingsPanelOption' }
													);

													var node_8 = sibling(node_7, 2);

													add_svelte_meta(
														() => SettingsPanelOption(node_8, {
															get heading() {
																return $delivery_provider().signed_urls_key_file_path_name;
															},

															get description() {
																return $delivery_provider().signed_urls_key_file_path_description;
															},
															textName: 'signed-urls-key-file-path',
															get placeholder() {
																return $delivery_provider().signed_urls_key_file_path_placeholder;
															},
															nested: true,
															get text() {
																return $settings()["signed-urls-key-file-path"];
															},

															set text($$value) {
																store_mutate(settings, untrack($settings)["signed-urls-key-file-path"] = $$value, untrack($settings));
															},
															$$legacy: true
														}),
														'component',
														DeliverySettingsPanel,
														71,
														5,
														{ componentTag: 'SettingsPanelOption' }
													);

													var node_9 = sibling(node_8, 2);

													add_svelte_meta(
														() => SettingsPanelOption(node_9, {
															get heading() {
																return $delivery_provider().signed_urls_object_prefix_name;
															},

															get description() {
																return $delivery_provider().signed_urls_object_prefix_description;
															},
															textName: 'signed-urls-object-prefix',
															placeholder: 'private/',
															nested: true,
															get text() {
																return $settings()["signed-urls-object-prefix"];
															},

															set text($$value) {
																store_mutate(settings, untrack($settings)["signed-urls-object-prefix"] = $$value, untrack($settings));
															},
															$$legacy: true
														}),
														'component',
														DeliverySettingsPanel,
														80,
														5,
														{ componentTag: 'SettingsPanelOption' }
													);

													append($$anchor, fragment_5);
												};

												add_svelte_meta(
													() => if_block(node_6, ($$render) => {
														if ($settings()["enable-signed-urls"]) $$render(consequent);
													}),
													'if',
													DeliverySettingsPanel,
													61,
													4
												);
											}

											append($$anchor, fragment_4);
										}),
										$$slots: { default: true },
										$$legacy: true
									}),
									'component',
									DeliverySettingsPanel,
									54,
									3,
									{ componentTag: 'SettingsPanelOption' }
								);
							};

							add_svelte_meta(
								() => if_block(node_5, ($$render) => {
									if ($delivery_provider().use_signed_urls_key_file_allowed && $settings()["enable-delivery-domain"]) $$render(consequent_1);
								}),
								'if',
								DeliverySettingsPanel,
								53,
								2
							);
						}

						append($$anchor, fragment_2);
					};

					add_svelte_meta(
						() => if_block(node_3, ($$render) => {
							if ($delivery_provider().delivery_domain_allowed) $$render(consequent_2);
						}),
						'if',
						DeliverySettingsPanel,
						43,
						1
					);
				}

				var node_10 = sibling(node_3, 2);

				add_svelte_meta(
					() => SettingsPanelOption(node_10, {
						get heading() {
							return $strings().force_https;
						},

						get description() {
							return $strings().force_https_desc;
						},
						toggleName: 'force-https',
						get toggle() {
							return $settings()["force-https"];
						},

						set toggle($$value) {
							store_mutate(settings, untrack($settings)["force-https"] = $$value, untrack($settings));
						},
						$$legacy: true
					}),
					'component',
					DeliverySettingsPanel,
					93,
					1,
					{ componentTag: 'SettingsPanelOption' }
				);

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		DeliverySettingsPanel,
		33,
		0,
		{ componentTag: 'Panel' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

DeliverySettingsSubPage[FILENAME] = 'ui/components/DeliverySettingsSubPage.svelte';

function DeliverySettingsSubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, DeliverySettingsSubPage);

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => SubPage($$anchor, {
			name: 'delivery-settings',
			route: '/media/delivery',
			children: wrap_snippet(DeliverySettingsSubPage, ($$anchor, $$slotProps) => {
				add_svelte_meta(() => DeliverySettingsPanel($$anchor, {}), 'component', DeliverySettingsSubPage, 7, 1, { componentTag: 'DeliverySettingsPanel' });
			}),
			$$slots: { default: true }
		}),
		'component',
		DeliverySettingsSubPage,
		6,
		0,
		{ componentTag: 'SubPage' }
	);

	return pop($$exports);
}

MediaSettings[FILENAME] = 'ui/components/MediaSettings.svelte';

var root$y = from_html(`<!> <!>`, 1);

function MediaSettings($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, MediaSettings);

	var $$exports = { ...legacy_api() };
	var fragment = root$y();
	var node = first_child(fragment);

	add_svelte_meta(() => StorageSettingsSubPage(node, {}), 'component', MediaSettings, 6, 0, { componentTag: 'StorageSettingsSubPage' });

	var node_1 = sibling(node, 2);

	add_svelte_meta(() => DeliverySettingsSubPage(node_1, {}), 'component', MediaSettings, 7, 0, { componentTag: 'DeliverySettingsSubPage' });
	append($$anchor, fragment);

	return pop($$exports);
}

UrlPreview[FILENAME] = 'ui/components/UrlPreview.svelte';

var root$x = add_locations(from_html(`<p> </p>`), UrlPreview[FILENAME], [[47, 3]]);
var root_1$d = add_locations(from_html(`<div><dt> </dt> <dd> </dd></div>`), UrlPreview[FILENAME], [[52, 5, [[53, 6], [54, 6]]]]);
var root_2$9 = add_locations(from_html(`<dl></dl>`), UrlPreview[FILENAME], [[50, 3]]);
var root_3$5 = from_html(`<!> <!>`, 1);

function UrlPreview($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, UrlPreview);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $settings_changed = () => (
		validate_store(settings_changed, 'settings_changed'),
		store_get(settings_changed, '$settings_changed', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	let parts = tag(state(proxy($urls().url_parts)), 'parts');

	/**
	 * When settings have changed, show their preview URL, otherwise show saved settings version.
	 *
	 * Note: This function **assigns** to the `parts` variable to defeat the reactive demons!
	 *
	 * @param {Object} urls
	 * @param {boolean} settingsChanged
	 * @param {Object} settings
	 *
	 * @returns boolean
	 */
	async function temporaryUrl(urls, settingsChanged, settings) {
		if (settingsChanged) {
			const response = (await track_reactivity_loss(api.post("url-preview", { "settings": settings })))();

			// Use temporary URLs if available.
			if (response.hasOwnProperty("url_parts")) {
				set(parts, response.url_parts, true);

				return true;
			}
		}

		// Reset back to saved URLs.
		set(parts, urls.url_parts, true);

		return false;
	}

	// Update parts when settings temporarily changed.
	user_effect(() => temporaryUrl($urls(), $settings_changed(), $settings()));

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			add_svelte_meta(
				() => Panel($$anchor, {
					name: 'url-preview',
					get heading() {
						return $strings().url_preview_title;
					},

					children: wrap_snippet(UrlPreview, ($$anchor, $$slotProps) => {
						var fragment_2 = root_3$5();
						var node_1 = first_child(fragment_2);

						add_svelte_meta(
							() => PanelRow(node_1, {
								class: 'desc',
								children: wrap_snippet(UrlPreview, ($$anchor, $$slotProps) => {
									var p = root$x();
									var text = only_child(p, true);

									template_effect(() => set_text(text, $strings().url_preview_desc));
									root$x.hydrate_assign_locations(p);
									append($$anchor, p);
								}),
								$$slots: { default: true }
							}),
							'component',
							UrlPreview,
							46,
							2,
							{ componentTag: 'PanelRow' }
						);

						var node_2 = sibling(node_1, 2);

						add_svelte_meta(
							() => PanelRow(node_2, {
								class: 'body flex-row',
								children: wrap_snippet(UrlPreview, ($$anchor, $$slotProps) => {
									var dl = root_2$9();

									add_svelte_meta(
										() => each(dl, 21, () => get$1(parts), (part) => part.title, ($$anchor, part) => {
											var div = root_1$d();
											var dt = child(div);
											var text_1 = only_child(dt, true);
											var dd = sibling(dt, 2);
											var text_2 = only_child(dd, true);

											reset(div);

											template_effect(() => {
												set_attribute(div, 'data-key', get$1(part).key);
												set_text(text_1, get$1(part).title);
												set_text(text_2, get$1(part).example);
											});

											transition(3, div, () => scale);
											root_1$d.hydrate_assign_locations(div);
											append($$anchor, div);
										}),
										'each',
										UrlPreview,
										51,
										4
									);

									reset(dl);
									root_2$9.hydrate_assign_locations(dl);
									append($$anchor, dl);
								}),
								$$slots: { default: true }
							}),
							'component',
							UrlPreview,
							49,
							2,
							{ componentTag: 'PanelRow' }
						);

						append($$anchor, fragment_2);
					}),
					$$slots: { default: true }
				}),
				'component',
				UrlPreview,
				45,
				1,
				{ componentTag: 'Panel' }
			);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(parts).length > 0) $$render(consequent);
			}),
			'if',
			UrlPreview,
			44,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

/**
 * Scrolls the notifications into view.
 */
function scrollNotificationsIntoView() {
	const element = document.getElementById( "notifications" );

	if ( element ) {
		element.scrollIntoView( { behavior: "smooth", block: "start" } );
	}
}

Footer[FILENAME] = 'ui/components/Footer.svelte';

var root$w = add_locations(from_html(`<div class="fixed-cta-block"><div class="buttons"><!> <!></div></div>`), Footer[FILENAME], [[66, 1, [[67, 2]]]]);

function Footer($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Footer);

	const $validationErrors = () => (
		validate_store(validationErrors, 'validationErrors'),
		store_get(validationErrors, '$validationErrors', $$stores)
	);

	const $settingsChangedStore = () => (
		validate_store(settingsChangedStore(), 'settingsChangedStore'),
		store_get(settingsChangedStore(), '$settingsChangedStore', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	let settingsStore = prop($$props, 'settingsStore', 3, settings),
		settingsChangedStore = prop($$props, 'settingsChangedStore', 3, settings_changed);

	let saving = tag(state(false), 'saving');
	let disabled = tag(user_derived(() => get$1(saving) || $validationErrors().size > 0), 'disabled');

	// On init, start with no validation errors.
	validationErrors.set(new Map());

	/**
	 * Handles a Cancel button click.
	 */
	function handleCancel() {
		settingsStore().reset();
	}

	/**
	 * Handles a Save button click.
	 *
	 * @return {Promise<void>}
	 */
	async function handleSave() {
		set(saving, true);
		appState.pausePeriodicFetch();

		const result = (await track_reactivity_loss(settingsStore().save()))();

		store_set(revalidatingSettings, true);

		const statePromise = appState.resumePeriodicFetch();

		// The save happened, whether anything changed or not.
		if (result.hasOwnProperty("saved") && result.hasOwnProperty("changed_settings")) {
			$$props.onRouteEvent({ event: "settings.save", data: result });
		}

		// After save make sure notifications are eyeballed.
		scrollNotificationsIntoView();

		set(saving, false);

		// Just make sure periodic state fetch promise is done with,
		// even though we don't really care about it.
		(await track_reactivity_loss(statePromise))();

		store_set(revalidatingSettings, false);
	}

	// On navigation away from a component showing the footer,
	// make sure settings are reset.
	onDestroy(() => settingsStore().reset());

	var $$exports = { ...legacy_api() };
	var fragment = comment();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			var div = root$w();
			var div_1 = child(div);
			var node_1 = child(div_1);

			add_svelte_meta(
				() => Button(node_1, {
					outline: true,
					onclick: handleCancel,
					children: wrap_snippet(Footer, ($$anchor, $$slotProps) => {
						next();

						var text$1 = text();

						template_effect(() => set_text(text$1, $strings().cancel_button));
						append($$anchor, text$1);
					}),
					$$slots: { default: true }
				}),
				'component',
				Footer,
				68,
				3,
				{ componentTag: 'Button' }
			);

			var node_2 = sibling(node_1, 2);

			add_svelte_meta(
				() => Button(node_2, {
					primary: true,
					onclick: handleSave,
					get disabled() {
						return get$1(disabled);
					},

					children: wrap_snippet(Footer, ($$anchor, $$slotProps) => {
						next();

						var text_1 = text();

						template_effect(() => set_text(text_1, $strings().save_changes));
						append($$anchor, text_1);
					}),
					$$slots: { default: true }
				}),
				'component',
				Footer,
				69,
				3,
				{ componentTag: 'Button' }
			);
			transition(3, div, () => slide);
			root$w.hydrate_assign_locations(div);
			append($$anchor, div);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if ($settingsChangedStore()) $$render(consequent);
			}),
			'if',
			Footer,
			65,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

MediaPage[FILENAME] = 'ui/components/MediaPage.svelte';

var root$v = from_html(`<!> <!> <!> <!>`, 1);
var root_1$c = from_html(`<!> <!> <!>`, 1);

function MediaPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, MediaPage);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settings_validation = () => (
		validate_store(settings_validation, 'settings_validation'),
		store_get(settings_validation, '$settings_validation', $$stores)
	);

	const $is_plugin_setup = () => (
		validate_store(is_plugin_setup, 'is_plugin_setup'),
		store_get(is_plugin_setup, '$is_plugin_setup', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "media");

	let sidebar = tag(state(null), 'sidebar');
	let render = tag(state(false), 'render');

	if (hasContext("sidebar")) {
		set(sidebar, getContext("sidebar"), true);
	}

	// Let all child components know if settings are currently locked.
	setContext("settingsLocked", settingsLocked);

	// We have a weird subnav here as both routes could be shown at same time.
	// So they are grouped, and CSS decides which is shown when width stops both from being shown.
	// The active route will determine the SubPage that is given the active class.
	const routes = { "*": MediaSettings };

	let items = tag(
		user_derived(() => [
			{
				route: "/",
				title: () => $strings().storage_settings_title,
				noticeIcon: $settings_validation()["storage"].type
			},

			{
				route: "/media/delivery",
				title: () => $strings().delivery_settings_title,
				noticeIcon: $settings_validation()["delivery"].type
			}
		]),
		'items'
	);

	onMount(() => {
		if ($is_plugin_setup()) {
			set(render, true);
		}
	});

	var $$exports = { ...legacy_api() };
	var fragment = root_1$c();
	var node = first_child(fragment);

	add_svelte_meta(
		() => Page(node, {
			get name() {
				return name();
			},

			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(MediaPage, ($$anchor, $$slotProps) => {
				var fragment_1 = comment();
				var node_1 = first_child(fragment_1);

				{
					var consequent = ($$anchor) => {
						var fragment_2 = root$v();
						var node_2 = first_child(fragment_2);

						add_svelte_meta(
							() => Notifications(node_2, {
								get tab() {
									return name();
								}
							}),
							'component',
							MediaPage,
							65,
							2,
							{ componentTag: 'Notifications' }
						);

						var node_3 = sibling(node_2, 2);

						add_svelte_meta(
							() => SubNav(node_3, {
								get name() {
									return name();
								},

								get items() {
									return get$1(items);
								},
								subpage: true
							}),
							'component',
							MediaPage,
							66,
							2,
							{ componentTag: 'SubNav' }
						);

						var node_4 = sibling(node_3, 2);

						add_svelte_meta(
							() => SubPages(node_4, {
								get name() {
									return name();
								},

								get routes() {
									return routes;
								}
							}),
							'component',
							MediaPage,
							67,
							2,
							{ componentTag: 'SubPages' }
						);

						var node_5 = sibling(node_4, 2);

						add_svelte_meta(() => UrlPreview(node_5, {}), 'component', MediaPage, 68, 2, { componentTag: 'UrlPreview' });
						append($$anchor, fragment_2);
					};

					add_svelte_meta(
						() => if_block(node_1, ($$render) => {
							if (get$1(render)) $$render(consequent);
						}),
						'if',
						MediaPage,
						64,
						1
					);
				}

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		MediaPage,
		63,
		0,
		{ componentTag: 'Page' }
	);

	var node_6 = sibling(node, 2);

	{
		var consequent_1 = ($$anchor) => {
			const SidebarComponent = tag(user_derived(() => get$1(sidebar)), 'SidebarComponent');

			get$1(SidebarComponent);

			var fragment_3 = comment();
			var node_7 = first_child(fragment_3);

			add_svelte_meta(
				() => component(node_7, () => get$1(SidebarComponent), ($$anchor, SidebarComponent_1) => {
					SidebarComponent_1($$anchor, {});
				}),
				'component',
				MediaPage,
				74,
				1,
				{ componentTag: 'SidebarComponent' }
			);

			append($$anchor, fragment_3);
		};

		add_svelte_meta(
			() => if_block(node_6, ($$render) => {
				if (get$1(sidebar) && get$1(render)) $$render(consequent_1);
			}),
			'if',
			MediaPage,
			72,
			0
		);
	}

	var node_8 = sibling(node_6, 2);

	add_svelte_meta(
		() => Footer(node_8, {
			get onRouteEvent() {
				return $$props.onRouteEvent;
			}
		}),
		'component',
		MediaPage,
		77,
		0,
		{ componentTag: 'Footer' }
	);

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

StoragePage[FILENAME] = 'ui/components/StoragePage.svelte';

var root$u = from_html(`<!> <!> <!>`, 1);

function StoragePage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, StoragePage);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $needs_access_keys = () => (
		validate_store(needs_access_keys, 'needs_access_keys'),
		store_get(needs_access_keys, '$needs_access_keys', $$stores)
	);

	const $location = () => (
		validate_store(location$1, 'location'),
		store_get(location$1, '$location', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "storage");

	// During initial setup some storage sub-pages behave differently.
	// Not having a bucket defined is akin to initial setup, but changing provider in sub page may also flip the switch.
	if ($current_settings().bucket) {
		setContext("initialSetup", false);
	} else {
		setContext("initialSetup", true);
	}

	// Let all child components know if settings are currently locked.
	setContext("settingsLocked", settingsLocked);

	const prefix = "/storage";
	let items = tag(state(proxy(pages.withPrefix(prefix))), 'items');
	let routes = tag(state(proxy(pages.routes(prefix))), 'routes');

	user_effect(() => {
		set(items, pages.withPrefix(prefix), true);
		set(routes, pages.routes(prefix), true);

		// Ensure only Storage Provider subpage can be visited if credentials not set.
		if ($needs_access_keys() && $location().startsWith("/storage/") && strict_equals($location(), "/storage/provider", false)) {
			push("/storage/provider");
		}
	});

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Page($$anchor, {
			get name() {
				return name();
			},
			subpage: true,
			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(StoragePage, ($$anchor, $$slotProps) => {
				var fragment_1 = root$u();
				var node = first_child(fragment_1);

				add_svelte_meta(() => Notifications(node, { tab: 'media', tabParent: 'media' }), 'component', StoragePage, 52, 1, { componentTag: 'Notifications' });

				var node_1 = sibling(node, 2);

				add_svelte_meta(
					() => SubNav(node_1, {
						get name() {
							return name();
						},

						get items() {
							return get$1(items);
						},
						progress: true
					}),
					'component',
					StoragePage,
					54,
					1,
					{ componentTag: 'SubNav' }
				);

				var node_2 = sibling(node_1, 2);

				add_svelte_meta(
					() => SubPages(node_2, {
						get name() {
							return name();
						},
						prefix,
						get routes() {
							return get$1(routes);
						},

						get onRouteEvent() {
							return $$props.onRouteEvent;
						}
					}),
					'component',
					StoragePage,
					56,
					1,
					{ componentTag: 'SubPages' }
				);

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		StoragePage,
		51,
		0,
		{ componentTag: 'Page' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

/**
 * Determines whether a page should be refreshed due to changes to settings.
 *
 * @param {boolean} saving
 * @param {object} previousSettings
 * @param {object} currentSettings
 * @param {object} previousDefines
 * @param {object} currentDefines
 *
 * @returns {boolean}
 */
function needsRefresh( saving, previousSettings, currentSettings, previousDefines, currentDefines ) {
	if ( saving ) {
		return false;
	}

	if ( objectsDiffer( [previousSettings, currentSettings] ) ) {
		return true;
	}

	return objectsDiffer( [previousDefines, currentDefines] );
}

TabButton[FILENAME] = 'ui/components/TabButton.svelte';

var root$t = add_locations(from_html(`<img type="image/svg+xml"/>`), TabButton[FILENAME], [[36, 2]]);
var root_1$b = add_locations(from_html(`<p> </p>`), TabButton[FILENAME], [[43, 2]]);
var root_2$8 = add_locations(from_html(`<img class="checkmark" type="image/svg+xml"/>`), TabButton[FILENAME], [[46, 2]]);
var root_3$4 = add_locations(from_html(`<a><!> <!> <!></a>`), TabButton[FILENAME], [[27, 0]]);

function TabButton($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, TabButton);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [active]
	 * @property {boolean} [disabled]
	 * @property {string} [icon]
	 * @property {string} [iconDesc]
	 * @property {string} [text]
	 * @property {string} [url]
	 * @property {function} [onclick]
	 */
	/** @type {Props} */
	let active = prop($$props, 'active', 3, false),
		disabled = prop($$props, 'disabled', 3, false),
		icon = prop($$props, 'icon', 3, ""),
		iconDesc = prop($$props, 'iconDesc', 3, ""),
		text = prop($$props, 'text', 3, ""),
		url = prop($$props, 'url', 19, () => $urls().settings);

	var $$exports = { ...legacy_api() };
	var a = root_3$4();
	let classes;
	var node = child(a);

	{
		var consequent = ($$anchor) => {
			var img = root$t();

			template_effect(() => {
				set_attribute(img, 'src', icon());
				set_attribute(img, 'alt', iconDesc());
			});

			root$t.hydrate_assign_locations(img);
			append($$anchor, img);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (icon()) $$render(consequent);
			}),
			'if',
			TabButton,
			35,
			1
		);
	}

	var node_1 = sibling(node, 2);

	{
		var consequent_1 = ($$anchor) => {
			var p = root_1$b();
			var text_1 = only_child(p, true);

			template_effect(() => set_text(text_1, text()));
			root_1$b.hydrate_assign_locations(p);
			append($$anchor, p);
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (text()) $$render(consequent_1);
			}),
			'if',
			TabButton,
			42,
			1
		);
	}

	var node_2 = sibling(node_1, 2);

	{
		var consequent_2 = ($$anchor) => {
			var img_1 = root_2$8();

			template_effect(() => {
				set_attribute(img_1, 'src', $urls().assets + 'img/icon/licence-checked.svg');
				set_attribute(img_1, 'alt', $strings().selected_desc);
			});

			root_2$8.hydrate_assign_locations(img_1);
			append($$anchor, img_1);
		};

		add_svelte_meta(
			() => if_block(node_2, ($$render) => {
				if (active()) $$render(consequent_2);
			}),
			'if',
			TabButton,
			45,
			1
		);
	}

	template_effect(() => {
		set_attribute(a, 'href', url());
		classes = set_class(a, 1, 'button-tab', null, classes, { active: active(), 'btn-disabled': disabled() });
		a.disabled = disabled();
	});

	delegated('click', a, function (...$$args) {
		apply(() => $$props.onclick, this, $$args, TabButton, [33, 2]);
	});

	root_3$4.hydrate_assign_locations(a);
	append($$anchor, a);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click']);

RadioButton[FILENAME] = 'ui/components/RadioButton.svelte';

var root$s = add_locations(from_html(`<p class="radio-desc"></p>`), RadioButton[FILENAME], [[32, 1]]);
var root_1$a = add_locations(from_html(`<div><label><input type="radio"/> <!></label></div> <!>`, 1), RadioButton[FILENAME], [[25, 0, [[26, 1, [[27, 2]]]]]]);

function RadioButton($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, RadioButton);

	const binding_group = [];

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [list]
	 * @property {boolean} [disabled]
	 * @property {string} [name]
	 * @property {string} [value]
	 * @property {string} [selected]
	 * @property {string} [desc]
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let list = prop($$props, 'list', 3, false),
		disabled = prop($$props, 'disabled', 3, false),
		name = prop($$props, 'name', 3, "options"),
		value = prop($$props, 'value', 3, ""),
		selected = prop($$props, 'selected', 15, ""),
		desc = prop($$props, 'desc', 3, "");

	var $$exports = { ...legacy_api() };
	var fragment = root_1$a();
	var div = first_child(fragment);
	let classes;
	var label = child(div);
	var input = child(label);

	var input_value;
	var node = sibling(input, 2);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', RadioButton, 28, 2, { snippetName: 'children' });

	var node_1 = sibling(div, 2);

	{
		var consequent = ($$anchor) => {
			var p = root$s();

			html(p, desc, true, void 0, void 0, void 0, [RadioButton[FILENAME], 33, 2]);
			root$s.hydrate_assign_locations(p);
			append($$anchor, p);
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (strict_equals(selected(), value()) && desc()) $$render(consequent);
			}),
			'if',
			RadioButton,
			31,
			0
		);
	}

	template_effect(() => {
		classes = set_class(div, 1, 'radio-btn', null, classes, { list: list(), disabled: disabled() });
		set_attribute(input, 'name', name());
		input.disabled = disabled();

		if (input_value !== (input_value = value())) {
			input.value = (input.__value = input_value) ?? '';
		}
	});

	bind_group(
		binding_group,
		[],
		input,
		() => {
			value();

			return selected();
		},
		function set($$value) {
			selected($$value);
		}
	);

	root_1$a.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	return pop($$exports);
}

AccessKeysDefine[FILENAME] = 'ui/components/AccessKeysDefine.svelte';

var root$r = add_locations(from_html(`<p></p> <pre> </pre>`, 1), AccessKeysDefine[FILENAME], [[5, 0], [7, 0]]);

function AccessKeysDefine($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, AccessKeysDefine);

	var $$exports = { ...legacy_api() };
	var fragment = root$r();
	var p = first_child(fragment);

	html(p, () => $$props.provider.define_access_keys_desc, true, void 0, void 0, void 0, [AccessKeysDefine[FILENAME], 5, 3]);

	var pre = sibling(p, 2);
	var text = only_child(pre, true);

	template_effect(() => set_text(text, $$props.provider.define_access_keys_example));
	root$r.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	return pop($$exports);
}

BackNextButtonsRow[FILENAME] = 'ui/components/BackNextButtonsRow.svelte';

var root$q = add_locations(from_html(`<div class="btn-row"><!> <!> <!></div>`), BackNextButtonsRow[FILENAME], [[69, 0]]);

function BackNextButtonsRow($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, BackNextButtonsRow);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [backText]
	 * @property {boolean} [backDisabled]
	 * @property {string} [backTitle]
	 * @property {boolean} [backVisible]
	 * @property {any} [skipText]
	 * @property {boolean} [skipDisabled]
	 * @property {string} [skipTitle]
	 * @property {boolean} [skipVisible]
	 * @property {any} [nextText]
	 * @property {boolean} [nextDisabled]
	 * @property {string} [nextTitle]
	 * @property {function} [onBack]
	 * @property {function} [onSkip]
	 * @property {function} [onNext]
	 */
	/** @type {Props} */
	let backText = prop($$props, 'backText', 19, () => $strings().back),
		backDisabled = prop($$props, 'backDisabled', 3, false),
		backTitle = prop($$props, 'backTitle', 3, ""),
		backVisible = prop($$props, 'backVisible', 3, false),
		skipText = prop($$props, 'skipText', 19, () => $strings().skip),
		skipDisabled = prop($$props, 'skipDisabled', 3, false),
		skipTitle = prop($$props, 'skipTitle', 3, ""),
		skipVisible = prop($$props, 'skipVisible', 3, false),
		nextText = prop($$props, 'nextText', 19, () => $strings().next),
		nextDisabled = prop($$props, 'nextDisabled', 3, false),
		nextTitle = prop($$props, 'nextTitle', 3, ""),
		onBack = prop($$props, 'onBack', 19, () => ({})),
		onSkip = prop($$props, 'onSkip', 19, () => ({})),
		onNext = prop($$props, 'onNext', 19, () => ({}));

	/**
	 * Handle back request, uses onBack callback if set.
	 */
	function handleBack() {
		if (strict_equals(typeof onBack(), "function")) {
			onBack()();
		}
	}

	/**
	 * Handle skip request, uses onSkip callback if set.
	 */
	function handleSkip() {
		if (strict_equals(typeof onSkip(), "function")) {
			onSkip()();
		}
	}

	/**
	 * Handle next request, uses onNext callback if set.
	 */
	function handleNext() {
		if (strict_equals(typeof onNext(), "function")) {
			onNext()();
		}
	}

	var $$exports = { ...legacy_api() };
	var div = root$q();
	var node = child(div);

	{
		var consequent = ($$anchor) => {
			add_svelte_meta(
				() => Button($$anchor, {
					large: true,
					onclick: handleBack,
					get disabled() {
						return backDisabled();
					},

					get title() {
						return backTitle();
					},

					children: wrap_snippet(BackNextButtonsRow, ($$anchor, $$slotProps) => {
						next();

						var text$1 = text();

						template_effect(() => set_text(text$1, backText()));
						append($$anchor, text$1);
					}),
					$$slots: { default: true }
				}),
				'component',
				BackNextButtonsRow,
				71,
				2,
				{ componentTag: 'Button' }
			);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (backVisible()) $$render(consequent);
			}),
			'if',
			BackNextButtonsRow,
			70,
			1
		);
	}

	var node_1 = sibling(node, 2);

	{
		var consequent_1 = ($$anchor) => {
			add_svelte_meta(
				() => Button($$anchor, {
					large: true,
					outline: true,
					onclick: handleSkip,
					get disabled() {
						return skipDisabled();
					},

					get title() {
						return skipTitle();
					},

					children: wrap_snippet(BackNextButtonsRow, ($$anchor, $$slotProps) => {
						next();

						var text_1 = text();

						template_effect(() => set_text(text_1, skipText()));
						append($$anchor, text_1);
					}),
					$$slots: { default: true }
				}),
				'component',
				BackNextButtonsRow,
				81,
				2,
				{ componentTag: 'Button' }
			);
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (skipVisible()) $$render(consequent_1);
			}),
			'if',
			BackNextButtonsRow,
			80,
			1
		);
	}

	var node_2 = sibling(node_1, 2);

	add_svelte_meta(
		() => Button(node_2, {
			large: true,
			primary: true,
			onclick: handleNext,
			get disabled() {
				return nextDisabled();
			},

			get title() {
				return nextTitle();
			},

			children: wrap_snippet(BackNextButtonsRow, ($$anchor, $$slotProps) => {
				next();

				var text_2 = text();

				template_effect(() => set_text(text_2, nextText()));
				append($$anchor, text_2);
			}),
			$$slots: { default: true }
		}),
		'component',
		BackNextButtonsRow,
		91,
		1,
		{ componentTag: 'Button' }
	);
	root$q.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

KeyFileDefine[FILENAME] = 'ui/components/KeyFileDefine.svelte';

var root$p = add_locations(from_html(`<p></p> <pre> </pre>`, 1), KeyFileDefine[FILENAME], [[5, 0], [7, 0]]);

function KeyFileDefine($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, KeyFileDefine);

	var $$exports = { ...legacy_api() };
	var fragment = root$p();
	var p = first_child(fragment);

	html(p, () => $$props.provider.define_key_file_desc, true, void 0, void 0, void 0, [KeyFileDefine[FILENAME], 5, 3]);

	var pre = sibling(p, 2);
	var text = only_child(pre, true);

	template_effect(() => set_text(text, $$props.provider.define_key_file_example));
	root$p.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	return pop($$exports);
}

UseServerRolesDefine[FILENAME] = 'ui/components/UseServerRolesDefine.svelte';

var root$o = add_locations(from_html(`<p></p> <pre> </pre>`, 1), UseServerRolesDefine[FILENAME], [[5, 0], [7, 0]]);

function UseServerRolesDefine($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, UseServerRolesDefine);

	var $$exports = { ...legacy_api() };
	var fragment = root$o();
	var p = first_child(fragment);

	html(p, () => $$props.provider.use_server_roles_desc, true, void 0, void 0, void 0, [UseServerRolesDefine[FILENAME], 5, 3]);

	var pre = sibling(p, 2);
	var text = only_child(pre, true);

	template_effect(() => set_text(text, $$props.provider.use_server_roles_example));
	root$o.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	return pop($$exports);
}

AccessKeysEntry[FILENAME] = 'ui/components/AccessKeysEntry.svelte';

var root$n = add_locations(from_html(`<p></p> <label class="input-label"> </label> <input type="text" minlength="20" size="20"/> <label class="input-label"> </label> <input type="text" autocomplete="off" minlength="40" size="40"/>`, 1), AccessKeysEntry[FILENAME], [[27, 0], [29, 0], [30, 0], [41, 0], [42, 0]]);

function AccessKeysEntry($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, AccessKeysEntry);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} provider
	 * @property {string} [accessKeyId]
	 * @property {string} [secretAccessKey]
	 * @property {boolean} [disabled]
	 */
	/** @type {Props} */
	let accessKeyId = prop($$props, 'accessKeyId', 15, ""),
		secretAccessKey = prop($$props, 'secretAccessKey', 15, ""),
		disabled = prop($$props, 'disabled', 3, false);

	let accessKeyIdName = "access-key-id";
	let accessKeyIdLabel = $strings().access_key_id;
	let secretAccessKeyName = "secret-access-key";
	let secretAccessKeyLabel = $strings().secret_access_key;
	var $$exports = { ...legacy_api() };
	var fragment = root$n();
	var p = first_child(fragment);

	html(p, () => $$props.provider.enter_access_keys_desc, true, void 0, void 0, void 0, [AccessKeysEntry[FILENAME], 27, 3]);

	var label = sibling(p, 2);

	set_attribute(label, 'for', accessKeyIdName);

	var text = only_child(label, true);
	var input = sibling(label, 2);
	set_attribute(input, 'id', accessKeyIdName);
	set_attribute(input, 'name', accessKeyIdName);

	let classes;
	var label_1 = sibling(input, 2);

	set_attribute(label_1, 'for', secretAccessKeyName);

	var text_1 = only_child(label_1, true);
	var input_1 = sibling(label_1, 2);
	set_attribute(input_1, 'id', secretAccessKeyName);
	set_attribute(input_1, 'name', secretAccessKeyName);

	let classes_1;

	template_effect(() => {
		set_text(text, accessKeyIdLabel);
		input.disabled = disabled();
		classes = set_class(input, 1, '', null, classes, { disabled: disabled() });
		set_text(text_1, secretAccessKeyLabel);
		input_1.disabled = disabled();
		classes_1 = set_class(input_1, 1, '', null, classes_1, { disabled: disabled() });
	});

	bind_value(
		input,
		function get() {
			return accessKeyId();
		},
		function set($$value) {
			accessKeyId($$value);
		}
	);

	bind_value(
		input_1,
		function get() {
			return secretAccessKey();
		},
		function set($$value) {
			secretAccessKey($$value);
		}
	);

	root$n.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

KeyFileEntry[FILENAME] = 'ui/components/KeyFileEntry.svelte';

var root$m = add_locations(from_html(`<p></p> <label class="input-label"> </label> <textarea rows="10"></textarea>`, 1), KeyFileEntry[FILENAME], [[18, 0], [20, 0], [21, 0]]);

function KeyFileEntry($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, KeyFileEntry);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} provider
	 * @property {string} [value]
	 * @property {boolean} [disabled]
	 */
	/** @type {Props} */
	let value = prop($$props, 'value', 15, ""),
		disabled = prop($$props, 'disabled', 3, false);

	let name = "key-file";
	let label = $strings().key_file;
	var $$exports = { ...legacy_api() };
	var fragment = root$m();
	var p = first_child(fragment);

	html(p, () => $$props.provider.enter_key_file_desc, true, void 0, void 0, void 0, [KeyFileEntry[FILENAME], 18, 3]);

	var label_1 = sibling(p, 2);

	set_attribute(label_1, 'for', name);

	var text = only_child(label_1, true);
	var textarea = sibling(label_1, 2);
	set_attribute(textarea, 'id', name);
	set_attribute(textarea, 'name', name);

	let classes;

	template_effect(() => {
		set_text(text, label);
		textarea.disabled = disabled();
		classes = set_class(textarea, 1, '', null, classes, { disabled: disabled() });
	});

	bind_value(
		textarea,
		function get() {
			return value();
		},
		function set($$value) {
			value($$value);
		}
	);

	root$m.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

StorageProviderSubPage[FILENAME] = 'ui/components/StorageProviderSubPage.svelte';

var root$l = add_locations(from_html(`<p></p>`), StorageProviderSubPage[FILENAME], [[219, 3]]);
var root_1$9 = add_locations(from_html(`<p></p>`), StorageProviderSubPage[FILENAME], [[239, 4]]);
var root_2$7 = from_html(`<!> <!>`, 1);
var root_3$3 = from_html(`<!> <!> <!>`, 1);
var root_4$3 = from_html(`<!> <!> <!> <!> <!>`, 1);

function StorageProviderSubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, StorageProviderSubPage);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $defined_settings = () => (
		validate_store(defined_settings, 'defined_settings'),
		store_get(defined_settings, '$defined_settings', $$stores)
	);

	const $needs_refresh = () => (
		validate_store(needs_refresh, 'needs_refresh'),
		store_get(needs_refresh, '$needs_refresh', $$stores)
	);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const $counts = () => (
		validate_store(counts, 'counts'),
		store_get(counts, '$counts', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $storage_providers = () => (
		validate_store(storage_providers, 'storage_providers'),
		store_get(storage_providers, '$storage_providers', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	// Need to be careful about throwing unneeded warnings.
	let initialSettings = tag(state(proxy($current_settings())), 'initialSettings');

	if (hasContext("initialSettings")) {
		set(initialSettings, getContext("initialSettings"), true);
	}

	// As this page does not directly alter the settings store until done,
	// we need to keep track of any changes made elsewhere and prompt
	// the user to refresh the page.
	let saving = tag(state(false), 'saving');

	const previousSettings = { ...$current_settings() };
	const previousDefines = { ...$defined_settings() };

	user_pre_effect(() => {
		store_set(needs_refresh, $needs_refresh() || needsRefresh(get$1(saving), previousSettings, $current_settings(), previousDefines, $defined_settings()));
	});

	/*
	 * 1. Select Storage Provider
	 */
	let storageProvider = tag(state(proxy({ ...$storage_provider() })), 'storageProvider');

	let defined = tag(user_derived(() => $defined_settings().includes("provider")), 'defined');
	let disabled = tag(user_derived(() => get$1(defined) || $needs_refresh() || $settingsLocked()), 'disabled');

	/**
	 * Handles picking different storage provider.
	 *
	 * @param {Object} provider
	 */
	function handleChooseProvider(provider) {
		if (get$1(disabled)) {
			return;
		}

		set(storageProvider, provider, true);

		// Now make sure authMethod is valid for chosen storage provider.
		set(authMethod, getAuthMethod(get$1(storageProvider), get$1(authMethod)), true);
	}

	let changedWithOffloaded = tag(user_derived(() => strict_equals(get$1(initialSettings).provider, get$1(storageProvider).provider_key_name, false) && $counts().offloaded > 0), 'changedWithOffloaded');

	/*
	 * 2. Select Authentication method
	 */
	let accessKeyId = tag(state(proxy($settings()["access-key-id"])), 'accessKeyId');

	let secretAccessKey = tag(state(proxy($settings()["secret-access-key"])), 'secretAccessKey');
	let keyFile = tag(state(proxy($settings()["key-file"] ? JSON.stringify($settings()["key-file"]) : "")), 'keyFile');

	/**
	 * For the given current storage provider, determine the authentication method or fallback to currently selected.
	 * It's possible that the storage provider can be freely changed but the
	 * authentication method is defined (fixed) differently for each, or freely changeable too.
	 * The order of evaluation in this function is important and mirrors the server side evaluation order.
	 *
	 * @param {provider} provider
	 * @param {string} current auth method, one of "define", "server-role" or "database" if set.
	 *
	 * @return {string}
	 */
	function getAuthMethod(provider, current = "") {
		if (provider.use_access_keys_allowed && provider.used_access_keys_constants.length) {
			return "define";
		}

		if (provider.use_key_file_allowed && provider.used_key_file_path_constants.length) {
			return "define";
		}

		if (provider.use_server_roles_allowed && provider.used_server_roles_constants.length) {
			return "server-role";
		}

		if (strict_equals(current, "server-role") && !provider.use_server_roles_allowed) {
			return "define";
		}

		if (strict_equals(current.length, 0)) {
			if (provider.use_access_keys_allowed && (get$1(accessKeyId) || get$1(secretAccessKey))) {
				return "database";
			}

			if (provider.use_key_file_allowed && get$1(keyFile)) {
				return "database";
			}

			if (provider.use_server_roles_allowed && $settings()["use-server-roles"]) {
				return "server-role";
			}

			// Default to most secure option.
			return "define";
		}

		return current;
	}

	// Set initial auth method.
	// svelte-ignore state_referenced_locally
	let authMethod = tag(state(proxy(getAuthMethod(get$1(storageProvider)))), 'authMethod');

	// If auth method is not allowed to be database, then either define or server-role is being forced, likely by a define.
	let authDefined = tag(user_derived(() => strict_equals("database", getAuthMethod(get$1(storageProvider), "database"), false)), 'authDefined');

	let authDisabled = tag(user_derived(() => get$1(authDefined) || $needs_refresh() || $settingsLocked()), 'authDisabled');

	/*
	 * 3. Save Authentication Credentials
	 */
	/**
	 * Returns a title string to be used for the credentials panel as appropriate for the auth method.
	 *
	 * @param {string} method
	 * @return {*}
	 */
	function getCredentialsTitle(method) {
		return $strings().auth_method_title[method];
	}

	let saveCredentialsTitle = tag(user_derived(() => getCredentialsTitle(get$1(authMethod))), 'saveCredentialsTitle');

	/*
	 * Do Something!
	 */
	/**
	 * Handles a Next button click.
	 *
	 * @return {Promise<void>}
	 */
	async function handleNext() {
		set(saving, true);
		appState.pausePeriodicFetch();
		store_mutate(settings, untrack($settings).provider = get$1(storageProvider).provider_key_name, untrack($settings));
		store_mutate(settings, untrack($settings)["access-key-id"] = get$1(accessKeyId), untrack($settings));
		store_mutate(settings, untrack($settings)["secret-access-key"] = get$1(secretAccessKey), untrack($settings));
		store_mutate(settings, untrack($settings)["use-server-roles"] = strict_equals(get$1(authMethod), "server-role"), untrack($settings));
		store_mutate(settings, untrack($settings)["key-file"] = get$1(keyFile), untrack($settings));

		const result = (await track_reactivity_loss(settings.save()))();

		// If something went wrong, don't move onto next step.
		if (!result.hasOwnProperty("saved") || !result.saved) {
			settings.reset();
			set(saving, false);
			(await track_reactivity_loss(appState.resumePeriodicFetch()))();
			scrollNotificationsIntoView();

			return;
		}

		store_set(revalidatingSettings, true);

		const statePromise = appState.resumePeriodicFetch();

		$$props.onRouteEvent({ event: "settings.save", data: result });

		// Just make sure periodic state fetch promise is done with,
		// even though we don't really care about it.
		(await track_reactivity_loss(statePromise))();

		store_set(revalidatingSettings, false);
	}

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => SubPage($$anchor, {
			name: 'storage-provider-settings',
			route: '/storage/provider',
			children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root_4$3();
				var node = first_child(fragment_1);

				{
					var consequent = ($$anchor) => {
						add_svelte_meta(
							() => Notification($$anchor, {
								inline: true,
								warning: true,
								get heading() {
									return get$1(storageProvider).media_already_offloaded_warning.heading;
								},

								children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
									var p = root$l();

									html(p, () => get$1(storageProvider).media_already_offloaded_warning.message, true, void 0, void 0, void 0, [StorageProviderSubPage[FILENAME], 219, 6]);
									reset(p);
									root$l.hydrate_assign_locations(p);
									append($$anchor, p);
								}),
								$$slots: { default: true }
							}),
							'component',
							StorageProviderSubPage,
							218,
							2,
							{ componentTag: 'Notification' }
						);
					};

					add_svelte_meta(
						() => if_block(node, ($$render) => {
							if (get$1(changedWithOffloaded)) $$render(consequent);
						}),
						'if',
						StorageProviderSubPage,
						217,
						1
					);
				}

				var node_1 = sibling(node, 2);

				add_svelte_meta(
					() => Panel(node_1, {
						get heading() {
							return $strings().select_storage_provider_title;
						},

						get defined() {
							return get$1(defined);
						},
						multi: true,
						children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
							add_svelte_meta(
								() => PanelRow($$anchor, {
									class: 'body flex-row tab-buttons',
									children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
										var fragment_4 = root_2$7();
										var node_2 = first_child(fragment_4);

										add_svelte_meta(
											() => each(node_2, 1, () => Object.values($storage_providers()), index, ($$anchor, provider) => {
												var fragment_5 = comment();
												var node_3 = first_child(fragment_5);

												{
													var consequent_1 = ($$anchor) => {
														{
															let $0 = user_derived(() => strict_equals(get$1(provider).provider_key_name, get$1(storageProvider).provider_key_name));

															add_svelte_meta(
																() => TabButton($$anchor, {
																	get active() {
																		return get$1($0);
																	},

																	get disabled() {
																		return get$1(disabled);
																	},

																	get icon() {
																		return get$1(provider).icon;
																	},

																	get iconDesc() {
																		return get$1(provider).icon_desc;
																	},

																	get text() {
																		return get$1(provider).provider_service_name;
																	},

																	onclick: (event) => {
																		event.preventDefault();
																		handleChooseProvider(get$1(provider));
																	}
																}),
																'component',
																StorageProviderSubPage,
																227,
																5,
																{ componentTag: 'TabButton' }
															);
														}
													};

													add_svelte_meta(
														() => if_block(node_3, ($$render) => {
															if (!get$1(provider).is_deprecated || strict_equals(get$1(provider).provider_key_name, get$1(storageProvider).provider_key_name)) $$render(consequent_1);
														}),
														'if',
														StorageProviderSubPage,
														226,
														4
													);
												}

												append($$anchor, fragment_5);
											}),
											'each',
											StorageProviderSubPage,
											225,
											3
										);

										var node_4 = sibling(node_2, 2);

										add_svelte_meta(
											() => Notification(node_4, {
												class: 'notice-qsg',
												children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
													var p_1 = root_1$9();

													html(p_1, () => get$1(storageProvider).get_access_keys_help, true, void 0, void 0, void 0, [StorageProviderSubPage[FILENAME], 239, 7]);
													reset(p_1);
													root_1$9.hydrate_assign_locations(p_1);
													append($$anchor, p_1);
												}),
												$$slots: { default: true }
											}),
											'component',
											StorageProviderSubPage,
											238,
											3,
											{ componentTag: 'Notification' }
										);

										append($$anchor, fragment_4);
									}),
									$$slots: { default: true }
								}),
								'component',
								StorageProviderSubPage,
								224,
								2,
								{ componentTag: 'PanelRow' }
							);
						}),
						$$slots: { default: true }
					}),
					'component',
					StorageProviderSubPage,
					223,
					1,
					{ componentTag: 'Panel' }
				);

				var node_5 = sibling(node_1, 2);

				add_svelte_meta(
					() => Panel(node_5, {
						get heading() {
							return $strings().select_auth_method_title;
						},

						get defined() {
							return get$1(authDefined);
						},
						multi: true,
						children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
							add_svelte_meta(
								() => PanelRow($$anchor, {
									class: 'body flex-column',
									children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
										var fragment_8 = root_3$3();
										var node_6 = first_child(fragment_8);

										{
											var consequent_2 = ($$anchor) => {
												add_svelte_meta(
													() => RadioButton($$anchor, {
														get disabled() {
															return get$1(authDisabled);
														},
														value: 'define',
														get desc() {
															return get$1(storageProvider).defined_auth_desc;
														},

														get selected() {
															return get$1(authMethod);
														},

														set selected($$value) {
															set(authMethod, $$value, true);
														},

														children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
															next();

															var text$1 = text();

															template_effect(() => set_text(text$1, $strings().define_access_keys));
															append($$anchor, text$1);
														}),
														$$slots: { default: true }
													}),
													'component',
													StorageProviderSubPage,
													248,
													4,
													{ componentTag: 'RadioButton' }
												);
											};

											var consequent_3 = ($$anchor) => {
												add_svelte_meta(
													() => RadioButton($$anchor, {
														get disabled() {
															return get$1(authDisabled);
														},
														value: 'define',
														get desc() {
															return get$1(storageProvider).defined_auth_desc;
														},

														get selected() {
															return get$1(authMethod);
														},

														set selected($$value) {
															set(authMethod, $$value, true);
														},

														children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
															next();

															var text_1 = text();

															template_effect(() => set_text(text_1, $strings().define_key_file_path));
															append($$anchor, text_1);
														}),
														$$slots: { default: true }
													}),
													'component',
													StorageProviderSubPage,
													252,
													4,
													{ componentTag: 'RadioButton' }
												);
											};

											add_svelte_meta(
												() => if_block(node_6, ($$render) => {
													if (get$1(storageProvider).use_access_keys_allowed) $$render(consequent_2); else if (get$1(storageProvider).use_key_file_allowed) $$render(consequent_3, 1);
												}),
												'if',
												StorageProviderSubPage,
												247,
												3
											);
										}

										var node_7 = sibling(node_6, 2);

										{
											var consequent_4 = ($$anchor) => {
												add_svelte_meta(
													() => RadioButton($$anchor, {
														get disabled() {
															return get$1(authDisabled);
														},
														value: 'server-role',
														get desc() {
															return get$1(storageProvider).defined_auth_desc;
														},

														get selected() {
															return get$1(authMethod);
														},

														set selected($$value) {
															set(authMethod, $$value, true);
														},

														children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
															next();

															var text_2 = text();

															template_effect(() => set_text(text_2, get$1(storageProvider).use_server_roles_title));
															append($$anchor, text_2);
														}),
														$$slots: { default: true }
													}),
													'component',
													StorageProviderSubPage,
													259,
													4,
													{ componentTag: 'RadioButton' }
												);
											};

											add_svelte_meta(
												() => if_block(node_7, ($$render) => {
													if (get$1(storageProvider).use_server_roles_allowed) $$render(consequent_4);
												}),
												'if',
												StorageProviderSubPage,
												258,
												3
											);
										}

										var node_8 = sibling(node_7, 2);

										{
											var consequent_5 = ($$anchor) => {
												add_svelte_meta(
													() => RadioButton($$anchor, {
														get disabled() {
															return get$1(authDisabled);
														},
														value: 'database',
														get selected() {
															return get$1(authMethod);
														},

														set selected($$value) {
															set(authMethod, $$value, true);
														},

														children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
															next();

															var text_3 = text();

															template_effect(() => set_text(text_3, $strings().store_access_keys_in_db));
															append($$anchor, text_3);
														}),
														$$slots: { default: true }
													}),
													'component',
													StorageProviderSubPage,
													266,
													4,
													{ componentTag: 'RadioButton' }
												);
											};

											var consequent_6 = ($$anchor) => {
												add_svelte_meta(
													() => RadioButton($$anchor, {
														get disabled() {
															return get$1(authDisabled);
														},
														value: 'database',
														get selected() {
															return get$1(authMethod);
														},

														set selected($$value) {
															set(authMethod, $$value, true);
														},

														children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
															next();

															var text_4 = text();

															template_effect(() => set_text(text_4, $strings().store_key_file_in_db));
															append($$anchor, text_4);
														}),
														$$slots: { default: true }
													}),
													'component',
													StorageProviderSubPage,
													270,
													4,
													{ componentTag: 'RadioButton' }
												);
											};

											add_svelte_meta(
												() => if_block(node_8, ($$render) => {
													if (get$1(storageProvider).use_access_keys_allowed) $$render(consequent_5); else if (get$1(storageProvider).use_key_file_allowed) $$render(consequent_6, 1);
												}),
												'if',
												StorageProviderSubPage,
												265,
												3
											);
										}

										append($$anchor, fragment_8);
									}),
									$$slots: { default: true }
								}),
								'component',
								StorageProviderSubPage,
								245,
								2,
								{ componentTag: 'PanelRow' }
							);
						}),
						$$slots: { default: true }
					}),
					'component',
					StorageProviderSubPage,
					244,
					1,
					{ componentTag: 'Panel' }
				);

				var node_9 = sibling(node_5, 2);

				{
					var consequent_12 = ($$anchor) => {
						add_svelte_meta(
							() => Panel($$anchor, {
								get heading() {
									return get$1(saveCredentialsTitle);
								},
								multi: true,
								children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
									add_svelte_meta(
										() => PanelRow($$anchor, {
											class: 'body flex-column access-keys',
											children: wrap_snippet(StorageProviderSubPage, ($$anchor, $$slotProps) => {
												var fragment_21 = comment();
												var node_10 = first_child(fragment_21);

												{
													var consequent_7 = ($$anchor) => {
														add_svelte_meta(
															() => AccessKeysDefine($$anchor, {
																get provider() {
																	return get$1(storageProvider);
																}
															}),
															'component',
															StorageProviderSubPage,
															281,
															5,
															{ componentTag: 'AccessKeysDefine' }
														);
													};

													var consequent_8 = ($$anchor) => {
														add_svelte_meta(
															() => KeyFileDefine($$anchor, {
																get provider() {
																	return get$1(storageProvider);
																}
															}),
															'component',
															StorageProviderSubPage,
															283,
															5,
															{ componentTag: 'KeyFileDefine' }
														);
													};

													var consequent_9 = ($$anchor) => {
														add_svelte_meta(
															() => UseServerRolesDefine($$anchor, {
																get provider() {
																	return get$1(storageProvider);
																}
															}),
															'component',
															StorageProviderSubPage,
															285,
															5,
															{ componentTag: 'UseServerRolesDefine' }
														);
													};

													var consequent_10 = ($$anchor) => {
														add_svelte_meta(
															() => AccessKeysEntry($$anchor, {
																get provider() {
																	return get$1(storageProvider);
																},

																get disabled() {
																	return get$1(authDisabled);
																},

																get accessKeyId() {
																	return get$1(accessKeyId);
																},

																set accessKeyId($$value) {
																	set(accessKeyId, $$value, true);
																},

																get secretAccessKey() {
																	return get$1(secretAccessKey);
																},

																set secretAccessKey($$value) {
																	set(secretAccessKey, $$value, true);
																}
															}),
															'component',
															StorageProviderSubPage,
															287,
															5,
															{ componentTag: 'AccessKeysEntry' }
														);
													};

													var consequent_11 = ($$anchor) => {
														add_svelte_meta(
															() => KeyFileEntry($$anchor, {
																get provider() {
																	return get$1(storageProvider);
																},

																get value() {
																	return get$1(keyFile);
																},

																set value($$value) {
																	set(keyFile, $$value, true);
																}
															}),
															'component',
															StorageProviderSubPage,
															294,
															5,
															{ componentTag: 'KeyFileEntry' }
														);
													};

													add_svelte_meta(
														() => if_block(node_10, ($$render) => {
															if (strict_equals(get$1(authMethod), "define") && get$1(storageProvider).use_access_keys_allowed) $$render(consequent_7); else if (strict_equals(get$1(authMethod), "define") && get$1(storageProvider).use_key_file_allowed) $$render(consequent_8, 1); else if (strict_equals(get$1(authMethod), "server-role") && get$1(storageProvider).use_server_roles_allowed) $$render(consequent_9, 2); else if (strict_equals(get$1(authMethod), "database") && get$1(storageProvider).use_access_keys_allowed) $$render(consequent_10, 3); else if (strict_equals(get$1(authMethod), "database") && get$1(storageProvider).use_key_file_allowed) $$render(consequent_11, 4);
														}),
														'if',
														StorageProviderSubPage,
														280,
														4
													);
												}

												append($$anchor, fragment_21);
											}),
											$$slots: { default: true }
										}),
										'component',
										StorageProviderSubPage,
										279,
										3,
										{ componentTag: 'PanelRow' }
									);
								}),
								$$slots: { default: true }
							}),
							'component',
							StorageProviderSubPage,
							278,
							2,
							{ componentTag: 'Panel' }
						);
					};

					add_svelte_meta(
						() => if_block(node_9, ($$render) => {
							if (!get$1(authDefined)) $$render(consequent_12);
						}),
						'if',
						StorageProviderSubPage,
						277,
						1
					);
				}

				var node_11 = sibling(node_9, 2);

				{
					let $0 = user_derived(() => $needs_refresh() || $settingsLocked());

					add_svelte_meta(
						() => BackNextButtonsRow(node_11, {
							onNext: handleNext,
							get nextDisabled() {
								return get$1($0);
							},

							get nextText() {
								return $strings().save_and_continue;
							}
						}),
						'component',
						StorageProviderSubPage,
						300,
						1,
						{ componentTag: 'BackNextButtonsRow' }
					);
				}

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		StorageProviderSubPage,
		216,
		0,
		{ componentTag: 'SubPage' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

/**
 * A simple action to scroll the element into view if active.
 *
 * @param {Object} node
 * @param {boolean} active
 */
function scrollIntoView( node, active ) {
	if ( active ) {
		node.scrollIntoView( { behavior: "smooth", block: "center", inline: "nearest" } );
	}
}

Loading[FILENAME] = 'ui/components/Loading.svelte';

var root$k = add_locations(from_html(`<p> </p>`), Loading[FILENAME], [[5, 0]]);

function Loading($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, Loading);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	var $$exports = { ...legacy_api() };

	init();

	var p = root$k();
	var text = only_child(p, true);

	template_effect(() => set_text(text, $strings().loading));
	root$k.hydrate_assign_locations(p);
	append($$anchor, p);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

BucketSettingsSubPage[FILENAME] = 'ui/components/BucketSettingsSubPage.svelte';

var root$j = from_html(`<!> <!>`, 1);
var root_1$8 = add_locations(from_html(`<option> </option>`), BucketSettingsSubPage[FILENAME], [[328, 10]]);
var root_2$6 = add_locations(from_html(`<div class="region flex-column"><label class="input-label" for="region"> <!></label> <select name="region" id="region"></select></div>`), BucketSettingsSubPage[FILENAME], [[322, 7, [[323, 8], [326, 8]]]]);
var root_3$2 = add_locations(from_html(`<div class="flex-row align-center row"><div class="new-bucket-details flex-column"><label class="input-label" for="bucket-name"> </label> <input type="text" id="bucket-name" name="bucket" minlength="3"/></div> <!></div>`), BucketSettingsSubPage[FILENAME], [[306, 5, [[307, 6, [[308, 7], [309, 7]]]]]]);
var root_4$2 = add_locations(from_html(`<option> </option>`), BucketSettingsSubPage[FILENAME], [[348, 8]]);
var root_5$2 = add_locations(from_html(`<label class="input-label" for="list-region"> <!></label> <select name="region" id="list-region"></select>`, 1), BucketSettingsSubPage[FILENAME], [[343, 6], [346, 6]]);
var root_6$2 = add_locations(from_html(`<img class="icon status" type="image/svg+xml"/>`), BucketSettingsSubPage[FILENAME], [[376, 11]]);
var root_7$2 = add_locations(from_html(`<li><img class="icon bucket"/> <p> </p> <!></li>`), BucketSettingsSubPage[FILENAME], [[366, 9, [[373, 10], [374, 10]]]]);
var root_8$2 = add_locations(from_html(`<li class="row nothing-found"><p> </p></li>`), BucketSettingsSubPage[FILENAME], [[381, 8, [[382, 9]]]]);
var root_9$2 = add_locations(from_html(`<ul class="bucket-list"><!></ul>`), BucketSettingsSubPage[FILENAME], [[360, 6]]);
var root_10$2 = from_html(`<!> <!>`, 1);
var root_11$1 = add_locations(from_html(`<p class="input-error"> </p>`), BucketSettingsSubPage[FILENAME], [[389, 5]]);
var root_12$1 = add_locations(from_html(`<div class="flex-row align-center row radio-btns"><!> <!></div> <!> <!> <!>`, 1), BucketSettingsSubPage[FILENAME], [[300, 4]]);
var root_13$1 = add_locations(from_html(`<option> </option>`), BucketSettingsSubPage[FILENAME], [[419, 8]]);
var root_14$1 = add_locations(from_html(`<p class="input-error"> </p>`), BucketSettingsSubPage[FILENAME], [[430, 5]]);

var root_15 = add_locations(from_html(`<div class="flex-row align-center row"><div class="new-bucket-details flex-column"><label class="input-label" for="new-bucket-name"> </label> <input type="text" id="new-bucket-name" name="bucket" minlength="3"/></div> <div class="region flex-column"><label class="input-label" for="new-region"> <!></label> <select name="region" id="new-region"></select></div></div> <!>`, 1), BucketSettingsSubPage[FILENAME], [
	[
		398,
		4,
		[
			[399, 5, [[400, 6], [401, 6]]],
			[413, 5, [[414, 6], [417, 6]]]
		]
	]
]);

var root_16 = from_html(`<!> <!> <!> <!>`, 1);

function BucketSettingsSubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, BucketSettingsSubPage);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $defined_settings = () => (
		validate_store(defined_settings, 'defined_settings'),
		store_get(defined_settings, '$defined_settings', $$stores)
	);

	const $needs_refresh = () => (
		validate_store(needs_refresh, 'needs_refresh'),
		store_get(needs_refresh, '$needs_refresh', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	// Keep track of where we were at prior to any changes made here.
	let initialSettings = $current_settings();

	if (hasContext("initialSettings")) {
		initialSettings = getContext("initialSettings");
	}

	// As this page does not directly alter the settings store until done,
	// we need to keep track of any changes made elsewhere and prompt
	// the user to refresh the page.
	let saving = tag(state(false), 'saving');

	const previousSettings = { ...$current_settings() };
	const previousDefines = { ...$defined_settings() };

	user_pre_effect(() => {
		store_set(needs_refresh, $needs_refresh() || needsRefresh(get$1(saving), previousSettings, $current_settings(), previousDefines, $defined_settings()));
	});

	let bucketSource = tag(state("existing"), 'bucketSource');
	let enterOrSelectExisting = tag(state("enter"), 'enterOrSelectExisting');

	// If $defined_settings.bucket set, must use it, and disable change.
	let newBucket = tag(state(proxy($settings().bucket)), 'newBucket');

	let defined = tag(user_derived(() => $defined_settings().includes("bucket")), 'defined');
	let disabled = tag(user_derived(() => get$1(defined) || $needs_refresh() || $settingsLocked()), 'disabled');

	// If $defined_settings.region set, must use it, and disable change.
	let newRegion = tag(state(proxy($settings().region)), 'newRegion');

	let newRegionRequired = tag_proxy(proxy($storage_provider().region_required), 'newRegionRequired');
	let newRegionDefined = tag(user_derived(() => $defined_settings().includes("region")), 'newRegionDefined');
	let newRegionDisabled = tag(user_derived(() => get$1(newRegionDefined) || $needs_refresh() || $settingsLocked()), 'newRegionDisabled');

	/**
	 * Handles clicking the Existing radio button.
	 *
	 * @property {Event} [event]
	 */
	function handleExisting(event) {
		event.preventDefault();

		if (get$1(disabled)) {
			return;
		}

		set(bucketSource, "existing");
	}

	/**
	 * Handles clicking the New radio button.
	 *
	 * @property {Event} [event]
	 */
	function handleNew(event) {
		event.preventDefault();

		if (get$1(disabled)) {
			return;
		}

		set(bucketSource, "new");
	}

	/**
	 * Calls the API to get a list of existing buckets for the currently selected
	 * storage provider and region (if applicable).
	 *
	 * NOTE: This is used from an #await, which is an effect in Svelte 5,
	 *       and so should not access a store that might be updated dynamically,
	 *       otherwise the #await will be reanalyzed every time the store is updated.
	 *
	 * @param {string} region
	 *
	 * @return {Promise<*[]>}
	 */
	async function getBuckets(region) {
		let params = {};

		if (newRegionRequired) {
			params = { region };
		}

		let data = (await track_reactivity_loss(api.get("buckets", params)))();

		if (data.hasOwnProperty("buckets")) {
			if (strict_equals(data.buckets.filter((bucket) => strict_equals(bucket.Name, get$1(newBucket))).length, 0)) {
				set(newBucket, "");
			}

			return data.buckets;
		}

		set(newBucket, "");

		return [];
	}

	/**
	 * Calls the API to create a new bucket with the currently entered name and selected region.
	 *
	 * @return {Promise<boolean>}
	 */
	async function createBucket() {
		let data = (await track_reactivity_loss(api.post("buckets", { bucket: get$1(newBucket), region: get$1(newRegion) })))();

		if (data.hasOwnProperty("saved")) {
			return data.saved;
		}

		return false;
	}

	/**
	 * Potentially returns a reason that the provided bucket name is invalid.
	 *
	 * @param {string} bucket
	 * @param {string} source Either "existing" or "new".
	 * @param {string} existingType Either "enter" or "select".
	 *
	 * @return {string}
	 */
	function getInvalidBucketNameMessage(bucket, source, existingType) {
		// If there's an invalid region defined, don't even bother looking at bucket name.
		if (get$1(newRegionDefined) && (strict_equals(get$1(newRegion).length, 0) || !$storage_provider().regions.hasOwnProperty(get$1(newRegion)))) {
			return $strings().defined_region_invalid;
		}

		const bucketNamePattern = strict_equals(source, "new") ? /[^a-z0-9.\-]/ : /[^a-zA-Z0-9.\-_]/;
		let message = "";

		if (bucket.trim().length < 1) {
			if (strict_equals(source, "existing") && strict_equals(existingType, "select")) {
				message = $strings().no_bucket_selected;
			} else {
				message = $strings().create_bucket_name_missing;
			}
		} else if (strict_equals(true, bucketNamePattern.test(bucket))) {
			message = strict_equals(source, "new")
				? $strings().create_bucket_invalid_chars
				: $strings().select_bucket_invalid_chars;
		} else if (bucket.length < 3) {
			message = $strings().create_bucket_name_short;
		} else if (bucket.length > 63) {
			message = $strings().create_bucket_name_long;
		}

		return message;
	}

	let invalidBucketNameMessage = tag(user_derived(() => getInvalidBucketNameMessage(get$1(newBucket), get$1(bucketSource), get$1(enterOrSelectExisting))), 'invalidBucketNameMessage');

	/**
	 * Returns text to be used on Next button.
	 *
	 * @param {string} source Either "existing" or "new".
	 * @param {string} existingType Either "enter" or "select".
	 *
	 * @return {string}
	 */
	function getNextText(source, existingType) {
		if (strict_equals(source, "existing") && strict_equals(existingType, "enter")) {
			return $strings().save_enter_bucket;
		}

		if (strict_equals(source, "existing") && strict_equals(existingType, "select")) {
			return $strings().save_select_bucket;
		}

		if (strict_equals(source, "new")) {
			return $strings().save_new_bucket;
		}

		return $strings().next;
	}

	let nextText = tag(user_derived(() => getNextText(get$1(bucketSource), get$1(enterOrSelectExisting))), 'nextText');

	/**
	 * Handles a Next button click.
	 *
	 * @return {Promise<void>}
	 */
	async function handleNext() {
		if (strict_equals(get$1(bucketSource), "new") && strict_equals(false, (await track_reactivity_loss(createBucket()))())) {
			scrollNotificationsIntoView();

			return;
		}

		set(saving, true);
		appState.pausePeriodicFetch();
		store_mutate(settings, untrack($settings).bucket = get$1(newBucket), untrack($settings));
		store_mutate(settings, untrack($settings).region = get$1(newRegion), untrack($settings));

		const result = (await track_reactivity_loss(settings.save()))();

		// If something went wrong, don't move onto next step.
		if (result.hasOwnProperty("saved") && !result.saved) {
			settings.reset();
			set(saving, false);
			(await track_reactivity_loss(appState.resumePeriodicFetch()))();
			scrollNotificationsIntoView();

			return;
		}

		store_set(revalidatingSettings, true);

		const statePromise = appState.resumePeriodicFetch();

		result.bucketSource = get$1(bucketSource);
		result.initialSettings = initialSettings;
		$$props.onRouteEvent({ event: "settings.save", data: result, default: "/" });

		// Just make sure periodic state fetch promise is done with,
		// even though we don't really care about it.
		(await track_reactivity_loss(statePromise))();

		store_set(revalidatingSettings, false);
	}

	onMount(() => {
		// Default to first region in storage provider if not defined and not set or not valid.
		if (!get$1(newRegionDefined) && (strict_equals(get$1(newRegion).length, 0) || !$storage_provider().regions.hasOwnProperty(get$1(newRegion)))) {
			set(newRegion, Object.keys($storage_provider().regions)[0], true);
		}
	});

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => SubPage($$anchor, {
			name: 'bucket-settings',
			route: '/storage/bucket',
			children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root_16();
				var node = first_child(fragment_1);

				add_svelte_meta(
					() => Panel(node, {
						get heading() {
							return $strings().bucket_source_title;
						},
						multi: true,
						get defined() {
							return get$1(defined);
						},

						children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
							add_svelte_meta(
								() => PanelRow($$anchor, {
									class: 'body flex-row tab-buttons',
									children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
										var fragment_3 = root$j();
										var node_1 = first_child(fragment_3);

										{
											let $0 = user_derived(() => strict_equals(get$1(bucketSource), "existing"));

											add_svelte_meta(
												() => TabButton(node_1, {
													get active() {
														return get$1($0);
													},

													get disabled() {
														return get$1(disabled);
													},

													get text() {
														return $strings().use_existing_bucket;
													},
													onclick: handleExisting
												}),
												'component',
												BucketSettingsSubPage,
												282,
												3,
												{ componentTag: 'TabButton' }
											);
										}

										var node_2 = sibling(node_1, 2);

										{
											let $0 = user_derived(() => strict_equals(get$1(bucketSource), "new"));

											add_svelte_meta(
												() => TabButton(node_2, {
													get active() {
														return get$1($0);
													},

													get disabled() {
														return get$1(disabled);
													},

													get text() {
														return $strings().create_new_bucket;
													},
													onclick: handleNew
												}),
												'component',
												BucketSettingsSubPage,
												288,
												3,
												{ componentTag: 'TabButton' }
											);
										}

										append($$anchor, fragment_3);
									}),
									$$slots: { default: true }
								}),
								'component',
								BucketSettingsSubPage,
								281,
								2,
								{ componentTag: 'PanelRow' }
							);
						}),
						$$slots: { default: true }
					}),
					'component',
					BucketSettingsSubPage,
					280,
					1,
					{ componentTag: 'Panel' }
				);

				var node_3 = sibling(node, 2);

				{
					var consequent_7 = ($$anchor) => {
						add_svelte_meta(
							() => Panel($$anchor, {
								get heading() {
									return $strings().existing_bucket_title;
								},

								get storageProvider() {
									return $storage_provider();
								},
								multi: true,
								get defined() {
									return get$1(defined);
								},

								children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
									add_svelte_meta(
										() => PanelRow($$anchor, {
											class: 'body flex-column',
											children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
												var fragment_6 = root_12$1();
												var div = first_child(fragment_6);
												var node_4 = child(div);

												add_svelte_meta(
													() => RadioButton(node_4, {
														value: 'enter',
														list: true,
														get disabled() {
															return get$1(disabled);
														},

														get selected() {
															return get$1(enterOrSelectExisting);
														},

														set selected($$value) {
															set(enterOrSelectExisting, $$value, true);
														},

														children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
															next();

															var text$1 = text();

															template_effect(() => set_text(text$1, $strings().enter_bucket));
															append($$anchor, text$1);
														}),
														$$slots: { default: true }
													}),
													'component',
													BucketSettingsSubPage,
													301,
													5,
													{ componentTag: 'RadioButton' }
												);

												var node_5 = sibling(node_4, 2);

												add_svelte_meta(
													() => RadioButton(node_5, {
														value: 'select',
														list: true,
														get disabled() {
															return get$1(disabled);
														},

														get selected() {
															return get$1(enterOrSelectExisting);
														},

														set selected($$value) {
															set(enterOrSelectExisting, $$value, true);
														},

														children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
															next();

															var text_1 = text();

															template_effect(() => set_text(text_1, $strings().select_bucket));
															append($$anchor, text_1);
														}),
														$$slots: { default: true }
													}),
													'component',
													BucketSettingsSubPage,
													302,
													5,
													{ componentTag: 'RadioButton' }
												);

												reset(div);

												var node_6 = sibling(div, 2);

												{
													var consequent_1 = ($$anchor) => {
														var div_1 = root_3$2();
														var div_2 = child(div_1);
														var label = child(div_2);
														var text_2 = only_child(label, true);
														var input = sibling(label, 2);

														remove_input_defaults(input);

														let classes;

														reset(div_2);

														var node_7 = sibling(div_2, 2);

														{
															var consequent = ($$anchor) => {
																var div_3 = root_2$6();
																var label_1 = child(div_3);
																var text_3 = child(label_1);
																var node_8 = sibling(text_3);

																add_svelte_meta(
																	() => DefinedInWPConfig(node_8, {
																		get defined() {
																			return get$1(newRegionDefined);
																		}
																	}),
																	'component',
																	BucketSettingsSubPage,
																	324,
																	32,
																	{ componentTag: 'DefinedInWPConfig' }
																);

																reset(label_1);

																var select = sibling(label_1, 2);
																let classes_1;

																add_svelte_meta(
																	() => each(select, 5, () => Object.entries($storage_provider().regions), index, ($$anchor, $$item) => {
																		var $$array = user_derived(() => to_array(get$1($$item), 2));
																		let regionKey = () => get$1($$array)[0];

																		regionKey();

																		let regionName = () => get$1($$array)[1];

																		regionName();

																		var option = root_1$8();
																		var text_4 = only_child(option, true);
																		var option_value = {};

																		template_effect(() => {
																			set_selected(option, strict_equals(regionKey(), get$1(newRegion)));
																			set_text(text_4, regionName());

																			if (option_value !== (option_value = regionKey())) {
																				option.value = (option.__value = option_value) ?? '';
																			}
																		});

																		root_1$8.hydrate_assign_locations(option);
																		append($$anchor, option);
																	}),
																	'each',
																	BucketSettingsSubPage,
																	327,
																	9
																);

																reset(select);
																init_select(select);
																reset(div_3);

																template_effect(() => {
																	set_text(text_3, `${$strings().region ?? ''} `);
																	select.disabled = get$1(newRegionDisabled);
																	classes_1 = set_class(select, 1, '', null, classes_1, { disabled: get$1(newRegionDisabled) });
																});

																bind_select_value(
																	select,
																	function get() {
																		return get$1(newRegion);
																	},
																	function set$1($$value) {
																		set(newRegion, $$value);
																	}
																);

																root_2$6.hydrate_assign_locations(div_3);
																append($$anchor, div_3);
															};

															add_svelte_meta(
																() => if_block(node_7, ($$render) => {
																	if (newRegionRequired) $$render(consequent);
																}),
																'if',
																BucketSettingsSubPage,
																321,
																6
															);
														}

														reset(div_1);

														template_effect(() => {
															set_text(text_2, $strings().bucket_name);
															classes = set_class(input, 1, 'bucket-name', null, classes, { disabled: get$1(disabled) });
															set_attribute(input, 'placeholder', $strings().enter_bucket_name_placeholder);
															input.disabled = get$1(disabled);
														});

														bind_value(
															input,
															function get() {
																return get$1(newBucket);
															},
															function set$1($$value) {
																set(newBucket, $$value);
															}
														);

														root_3$2.hydrate_assign_locations(div_1);
														append($$anchor, div_1);
													};

													add_svelte_meta(
														() => if_block(node_6, ($$render) => {
															if (strict_equals(get$1(enterOrSelectExisting), "enter")) $$render(consequent_1);
														}),
														'if',
														BucketSettingsSubPage,
														305,
														4
													);
												}

												var node_9 = sibling(node_6, 2);

												{
													var consequent_5 = ($$anchor) => {
														var fragment_9 = root_10$2();
														var node_10 = first_child(fragment_9);

														{
															var consequent_2 = ($$anchor) => {
																var fragment_10 = root_5$2();
																var label_2 = first_child(fragment_10);
																var text_5 = child(label_2);
																var node_11 = sibling(text_5);

																add_svelte_meta(
																	() => DefinedInWPConfig(node_11, {
																		get defined() {
																			return get$1(newRegionDefined);
																		}
																	}),
																	'component',
																	BucketSettingsSubPage,
																	344,
																	30,
																	{ componentTag: 'DefinedInWPConfig' }
																);

																reset(label_2);

																var select_1 = sibling(label_2, 2);
																let classes_2;

																add_svelte_meta(
																	() => each(select_1, 5, () => Object.entries($storage_provider().regions), index, ($$anchor, $$item) => {
																		var $$array_1 = user_derived(() => to_array(get$1($$item), 2));
																		let regionKey = () => get$1($$array_1)[0];

																		regionKey();

																		let regionName = () => get$1($$array_1)[1];

																		regionName();

																		var option_1 = root_4$2();
																		var text_6 = only_child(option_1, true);
																		var option_1_value = {};

																		template_effect(() => {
																			set_selected(option_1, strict_equals(regionKey(), get$1(newRegion)));
																			set_text(text_6, regionName());

																			if (option_1_value !== (option_1_value = regionKey())) {
																				option_1.value = (option_1.__value = option_1_value) ?? '';
																			}
																		});

																		root_4$2.hydrate_assign_locations(option_1);
																		append($$anchor, option_1);
																	}),
																	'each',
																	BucketSettingsSubPage,
																	347,
																	7
																);

																reset(select_1);
																init_select(select_1);

																template_effect(() => {
																	set_text(text_5, `${$strings().region ?? ''} `);
																	select_1.disabled = get$1(newRegionDisabled);
																	classes_2 = set_class(select_1, 1, '', null, classes_2, { disabled: get$1(newRegionDisabled) });
																});

																bind_select_value(
																	select_1,
																	function get() {
																		return get$1(newRegion);
																	},
																	function set$1($$value) {
																		set(newRegion, $$value);
																	}
																);

																root_5$2.hydrate_assign_locations(fragment_10);
																append($$anchor, fragment_10);
															};

															add_svelte_meta(
																() => if_block(node_10, ($$render) => {
																	if (newRegionRequired) $$render(consequent_2);
																}),
																'if',
																BucketSettingsSubPage,
																342,
																5
															);
														}

														var node_12 = sibling(node_10, 2);

														add_svelte_meta(
															() => await_block(
																node_12,
																() => getBuckets(get$1(newRegion)),
																($$anchor) => {
																	add_svelte_meta(() => Loading($$anchor, {}), 'component', BucketSettingsSubPage, 358, 6, { componentTag: 'Loading' });
																},
																($$anchor, buckets) => {
																	var ul = root_9$2();
																	var node_13 = child(ul);

																	{
																		var consequent_4 = ($$anchor) => {
																			var fragment_11 = comment();
																			var node_14 = first_child(fragment_11);

																			add_svelte_meta(
																				() => each(node_14, 17, () => get$1(buckets), index, ($$anchor, bucket) => {
																					var li = root_7$2();
																					let classes_3;
																					var img = child(li);
																					var p = sibling(img, 2);
																					var text_7 = only_child(p, true);
																					var node_15 = sibling(p, 2);

																					{
																						var consequent_3 = ($$anchor) => {
																							var img_1 = root_6$2();

																							template_effect(() => {
																								set_attribute(img_1, 'src', $urls().assets + 'img/icon/licence-checked.svg');
																								set_attribute(img_1, 'alt', $strings().selected_desc);
																							});

																							root_6$2.hydrate_assign_locations(img_1);
																							append($$anchor, img_1);
																						};

																						add_svelte_meta(
																							() => if_block(node_15, ($$render) => {
																								if (strict_equals(get$1(newBucket), get$1(bucket).Name)) $$render(consequent_3);
																							}),
																							'if',
																							BucketSettingsSubPage,
																							375,
																							10
																						);
																					}

																					reset(li);
																					action(li, ($$node, $$action_arg) => scrollIntoView?.($$node, $$action_arg), () => strict_equals(get$1(newBucket), get$1(bucket).Name));

																					template_effect(() => {
																						classes_3 = set_class(li, 1, 'row', null, classes_3, {
																							active: strict_equals(get$1(newBucket), get$1(bucket).Name)
																						});

																						set_attribute(li, 'data-bucket-name', get$1(bucket).Name);
																						set_attribute(img, 'src', $urls().assets + 'img/icon/bucket.svg');
																						set_attribute(img, 'alt', $strings().bucket_icon);
																						set_text(text_7, get$1(bucket).Name);
																					});

																					delegated('click', li, function click() {
																						return set(newBucket, get$1(bucket).Name, true);
																					});

																					root_7$2.hydrate_assign_locations(li);
																					append($$anchor, li);
																				}),
																				'each',
																				BucketSettingsSubPage,
																				362,
																				8
																			);

																			append($$anchor, fragment_11);
																		};

																		var alternate = ($$anchor) => {
																			var li_1 = root_8$2();
																			var p_1 = child(li_1);
																			var text_8 = only_child(p_1, true);

																			reset(li_1);
																			template_effect(() => set_text(text_8, $strings().nothing_found));
																			root_8$2.hydrate_assign_locations(li_1);
																			append($$anchor, li_1);
																		};

																		add_svelte_meta(
																			() => if_block(node_13, ($$render) => {
																				if (get$1(buckets).length) $$render(consequent_4); else $$render(alternate, -1);
																			}),
																			'if',
																			BucketSettingsSubPage,
																			361,
																			7
																		);
																	}

																	reset(ul);
																	root_9$2.hydrate_assign_locations(ul);
																	append($$anchor, ul);
																}
															),
															'await',
															BucketSettingsSubPage,
															357,
															5
														);

														append($$anchor, fragment_9);
													};

													add_svelte_meta(
														() => if_block(node_9, ($$render) => {
															if (strict_equals(get$1(enterOrSelectExisting), "select")) $$render(consequent_5);
														}),
														'if',
														BucketSettingsSubPage,
														341,
														4
													);
												}

												var node_16 = sibling(node_9, 2);

												{
													var consequent_6 = ($$anchor) => {
														var p_2 = root_11$1();
														var text_9 = only_child(p_2, true);

														template_effect(() => set_text(text_9, get$1(invalidBucketNameMessage)));
														transition(3, p_2, () => slide);
														root_11$1.hydrate_assign_locations(p_2);
														append($$anchor, p_2);
													};

													add_svelte_meta(
														() => if_block(node_16, ($$render) => {
															if (get$1(invalidBucketNameMessage)) $$render(consequent_6);
														}),
														'if',
														BucketSettingsSubPage,
														388,
														4
													);
												}

												root_12$1.hydrate_assign_locations(fragment_6);
												append($$anchor, fragment_6);
											}),
											$$slots: { default: true }
										}),
										'component',
										BucketSettingsSubPage,
										299,
										3,
										{ componentTag: 'PanelRow' }
									);
								}),
								$$slots: { default: true }
							}),
							'component',
							BucketSettingsSubPage,
							298,
							2,
							{ componentTag: 'Panel' }
						);
					};

					add_svelte_meta(
						() => if_block(node_3, ($$render) => {
							if (strict_equals(get$1(bucketSource), "existing")) $$render(consequent_7);
						}),
						'if',
						BucketSettingsSubPage,
						297,
						1
					);
				}

				var node_17 = sibling(node_3, 2);

				{
					var consequent_9 = ($$anchor) => {
						add_svelte_meta(
							() => Panel($$anchor, {
								get heading() {
									return $strings().new_bucket_title;
								},

								get storageProvider() {
									return $storage_provider();
								},
								multi: true,
								get defined() {
									return get$1(defined);
								},

								children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
									add_svelte_meta(
										() => PanelRow($$anchor, {
											class: 'body flex-column',
											children: wrap_snippet(BucketSettingsSubPage, ($$anchor, $$slotProps) => {
												var fragment_15 = root_15();
												var div_4 = first_child(fragment_15);
												var div_5 = child(div_4);
												var label_3 = child(div_5);
												var text_10 = only_child(label_3, true);
												var input_1 = sibling(label_3, 2);

												remove_input_defaults(input_1);

												let classes_4;

												reset(div_5);

												var div_6 = sibling(div_5, 2);
												var label_4 = child(div_6);
												var text_11 = child(label_4);
												var node_18 = sibling(text_11);

												add_svelte_meta(
													() => DefinedInWPConfig(node_18, {
														get defined() {
															return get$1(newRegionDefined);
														}
													}),
													'component',
													BucketSettingsSubPage,
													415,
													30,
													{ componentTag: 'DefinedInWPConfig' }
												);

												reset(label_4);

												var select_2 = sibling(label_4, 2);
												let classes_5;

												add_svelte_meta(
													() => each(select_2, 5, () => Object.entries($storage_provider().regions), index, ($$anchor, $$item) => {
														var $$array_2 = user_derived(() => to_array(get$1($$item), 2));
														let regionKey = () => get$1($$array_2)[0];

														regionKey();

														let regionName = () => get$1($$array_2)[1];

														regionName();

														var option_2 = root_13$1();
														var text_12 = only_child(option_2, true);
														var option_2_value = {};

														template_effect(() => {
															set_selected(option_2, strict_equals(regionKey(), get$1(newRegion)));
															set_text(text_12, regionName());

															if (option_2_value !== (option_2_value = regionKey())) {
																option_2.value = (option_2.__value = option_2_value) ?? '';
															}
														});

														root_13$1.hydrate_assign_locations(option_2);
														append($$anchor, option_2);
													}),
													'each',
													BucketSettingsSubPage,
													418,
													7
												);

												reset(select_2);
												init_select(select_2);
												reset(div_6);
												reset(div_4);

												var node_19 = sibling(div_4, 2);

												{
													var consequent_8 = ($$anchor) => {
														var p_3 = root_14$1();
														var text_13 = only_child(p_3, true);

														template_effect(() => set_text(text_13, get$1(invalidBucketNameMessage)));
														transition(3, p_3, () => slide);
														root_14$1.hydrate_assign_locations(p_3);
														append($$anchor, p_3);
													};

													add_svelte_meta(
														() => if_block(node_19, ($$render) => {
															if (get$1(invalidBucketNameMessage)) $$render(consequent_8);
														}),
														'if',
														BucketSettingsSubPage,
														429,
														4
													);
												}

												template_effect(() => {
													set_text(text_10, $strings().bucket_name);
													classes_4 = set_class(input_1, 1, 'bucket-name', null, classes_4, { disabled: get$1(disabled) });
													set_attribute(input_1, 'placeholder', $strings().enter_bucket_name_placeholder);
													input_1.disabled = get$1(disabled);
													set_text(text_11, `${$strings().region ?? ''} `);
													select_2.disabled = get$1(newRegionDisabled);
													classes_5 = set_class(select_2, 1, '', null, classes_5, { disabled: get$1(newRegionDisabled) });
												});

												bind_value(
													input_1,
													function get() {
														return get$1(newBucket);
													},
													function set$1($$value) {
														set(newBucket, $$value);
													}
												);

												bind_select_value(
													select_2,
													function get() {
														return get$1(newRegion);
													},
													function set$1($$value) {
														set(newRegion, $$value);
													}
												);

												root_15.hydrate_assign_locations(fragment_15);
												append($$anchor, fragment_15);
											}),
											$$slots: { default: true }
										}),
										'component',
										BucketSettingsSubPage,
										397,
										3,
										{ componentTag: 'PanelRow' }
									);
								}),
								$$slots: { default: true }
							}),
							'component',
							BucketSettingsSubPage,
							396,
							2,
							{ componentTag: 'Panel' }
						);
					};

					add_svelte_meta(
						() => if_block(node_17, ($$render) => {
							if (strict_equals(get$1(bucketSource), "new")) $$render(consequent_9);
						}),
						'if',
						BucketSettingsSubPage,
						395,
						1
					);
				}

				var node_20 = sibling(node_17, 2);

				{
					let $0 = user_derived(() => get$1(invalidBucketNameMessage) || $needs_refresh() || $settingsLocked());

					add_svelte_meta(
						() => BackNextButtonsRow(node_20, {
							onNext: handleNext,
							get nextText() {
								return get$1(nextText);
							},

							get nextDisabled() {
								return get$1($0);
							},

							get nextTitle() {
								return get$1(invalidBucketNameMessage);
							}
						}),
						'component',
						BucketSettingsSubPage,
						436,
						1,
						{ componentTag: 'BackNextButtonsRow' }
					);
				}

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		BucketSettingsSubPage,
		279,
		0,
		{ componentTag: 'SubPage' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click']);

Checkbox[FILENAME] = 'ui/components/Checkbox.svelte';

var root$i = add_locations(from_html(`<div><label class="toggle-label"><input type="checkbox"/> <!></label></div>`), Checkbox[FILENAME], [[19, 0, [[20, 1, [[21, 2]]]]]]);

function Checkbox($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Checkbox);

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {boolean} [checked]
	 * @property {boolean} [disabled]
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, ""),
		checked = prop($$props, 'checked', 15, false),
		disabled = prop($$props, 'disabled', 3, false);

	var $$exports = { ...legacy_api() };
	var div = root$i();
	let classes;
	var label = child(div);
	var input = child(label);

	var node = sibling(input, 2);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', Checkbox, 22, 2, { snippetName: 'children' });

	template_effect(() => {
		classes = set_class(div, 1, 'checkbox', null, classes, { locked: disabled(), disabled: disabled() });
		set_attribute(label, 'for', name());
		set_attribute(input, 'id', name());
		input.disabled = disabled();
	});

	bind_checked(
		input,
		function get() {
			return checked();
		},
		function set($$value) {
			checked($$value);
		}
	);

	root$i.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

SecuritySubPage[FILENAME] = 'ui/components/SecuritySubPage.svelte';

var root$h = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[229, 4], [230, 4]]);
var root_1$7 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[232, 4], [233, 4]]);
var root_2$5 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[235, 4], [236, 4]]);
var root_3$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[238, 4], [239, 4]]);
var root_4$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[241, 4], [242, 4]]);
var root_5$1 = add_locations(from_html(`<div><!></div>`), SecuritySubPage[FILENAME], [[246, 3]]);
var root_6$1 = from_html(`<!> <!>`, 1);
var root_7$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[264, 4], [265, 4]]);
var root_8$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[267, 4], [268, 4]]);
var root_9$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[270, 4], [271, 4]]);
var root_10$1 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[273, 4], [274, 4]]);
var root_11 = add_locations(from_html(`<p></p> <p><!> <!></p>`, 1), SecuritySubPage[FILENAME], [[276, 4], [277, 4]]);
var root_12 = add_locations(from_html(`<div><!></div>`), SecuritySubPage[FILENAME], [[281, 3]]);
var root_13 = from_html(`<!> <!>`, 1);
var root_14 = from_html(`<!> <!> <!>`, 1);

function SecuritySubPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SecuritySubPage);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $defined_settings = () => (
		validate_store(defined_settings, 'defined_settings'),
		store_get(defined_settings, '$defined_settings', $$stores)
	);

	const $needs_refresh = () => (
		validate_store(needs_refresh, 'needs_refresh'),
		store_get(needs_refresh, '$needs_refresh', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(get$1(settingsLocked), 'settingsLocked'),
		store_get(get$1(settingsLocked), '$settingsLocked', $$stores)
	);

	const $delivery_provider = () => (
		validate_store(delivery_provider, 'delivery_provider'),
		store_get(delivery_provider, '$delivery_provider', $$stores)
	);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	// Parent page may want to be locked.
	let settingsLocked = tag(state(proxy(writable(false))), 'settingsLocked');

	if (hasContext("settingsLocked")) {
		store_unsub(set(settingsLocked, getContext("settingsLocked"), true), '$settingsLocked', $$stores);
	}

	// As this page does not directly alter the settings store until done,
	// we need to keep track of any changes made elsewhere and prompt
	// the user to refresh the page.
	let saving = tag(state(false), 'saving');

	const previousSettings = { ...$current_settings() };
	const previousDefines = { ...$defined_settings() };

	user_pre_effect(() => {
		store_set(needs_refresh, $needs_refresh() || needsRefresh(get$1(saving), previousSettings, $current_settings(), previousDefines, $defined_settings()));
	});

	let blockPublicAccess = tag(state(proxy($settings()["block-public-access"])), 'blockPublicAccess');
	let bapaSetupConfirmed = tag(state(false), 'bapaSetupConfirmed');
	let objectOwnershipEnforced = tag(state(proxy($settings()["object-ownership-enforced"])), 'objectOwnershipEnforced');
	let ooeSetupConfirmed = tag(state(false), 'ooeSetupConfirmed');

	// During initial setup we show a slightly different page
	// if ACLs disabled but unsupported by Delivery Provider.
	let initialSetup = tag(state(false), 'initialSetup');

	if (hasContext("initialSetup")) {
		set(initialSetup, getContext("initialSetup"), true);
	}

	// If provider has changed, then still treat as initial setup.
	// svelte-ignore state_referenced_locally
	if (!get$1(initialSetup) && hasContext("initialSettings") && strict_equals(getContext("initialSettings").provider, $current_settings().provider, false)) {
		set(initialSetup, true);
	}

	/**
	 * Calls API to update the properties of the current bucket.
	 *
	 * @return {Promise<boolean|*>}
	 */
	async function updateBucketProperties() {
		let data = (await track_reactivity_loss(api.put("buckets", {
			bucket: $settings().bucket,
			blockPublicAccess: get$1(blockPublicAccess),
			objectOwnershipEnforced: get$1(objectOwnershipEnforced)
		})))();

		if (data.hasOwnProperty("saved")) {
			return data.saved;
		}

		return false;
	}

	/**
	 * Returns text to be displayed on Next button.
	 *
	 * @param {boolean} bapaCurrent
	 * @param {boolean} bapaNew
	 * @param {boolean} ooeCurrent
	 * @param {boolean} ooeNew
	 * @param {boolean} needsRefresh
	 * @param {boolean} settingsLocked
	 *
	 * @return {string}
	 */
	function getNextText(
		bapaCurrent,
		bapaNew,
		ooeCurrent,
		ooeNew,
		needsRefresh,
		settingsLocked
	) {
		if (needsRefresh || settingsLocked) {
			return $strings().settings_locked;
		}

		if (strict_equals(bapaCurrent, bapaNew, false) || strict_equals(ooeCurrent, ooeNew, false)) {
			return $strings().update_bucket_security;
		}

		return $strings().keep_bucket_security;
	}

	let nextText = tag(user_derived(() => getNextText($current_settings()["block-public-access"], get$1(blockPublicAccess), $current_settings()["object-ownership-enforced"], get$1(objectOwnershipEnforced), $needs_refresh(), $settingsLocked())), 'nextText');

	/**
	 * Determines whether the Next button should be disabled or not.
	 *
	 * If the delivery provider supports the security setting, then do not enable it until setup confirmed.
	 *
	 * All other scenarios result in safe results or warned against repercussions that are being explicitly ignored.
	 *
	 * @param {boolean} currentValue
	 * @param {boolean} newValue
	 * @param {boolean} supported
	 * @param {boolean} setupConfirmed
	 * @param {boolean} needsRefresh
	 * @param {boolean} settingsLocked
	 *
	 * @returns {boolean}
	 */
	function getNextDisabled(
		currentValue,
		newValue,
		supported,
		setupConfirmed,
		needsRefresh,
		settingsLocked
	) {
		return needsRefresh || settingsLocked || !currentValue && newValue && supported && !setupConfirmed;
	}

	let nextDisabled = tag(user_derived(() => getNextDisabled($current_settings()["block-public-access"], get$1(blockPublicAccess), $delivery_provider().block_public_access_supported, get$1(bapaSetupConfirmed), $needs_refresh(), $settingsLocked()) || getNextDisabled($current_settings()["object-ownership-enforced"], get$1(objectOwnershipEnforced), $delivery_provider().object_ownership_supported, get$1(ooeSetupConfirmed), $needs_refresh(), $settingsLocked())), 'nextDisabled');

	/**
	 * Handles a Next button click.
	 *
	 * @return {Promise<void>}
	 */
	async function handleNext() {
		if (strict_equals(get$1(blockPublicAccess), $current_settings()["block-public-access"]) && strict_equals(get$1(objectOwnershipEnforced), $current_settings()["object-ownership-enforced"])) {
			$$props.onRouteEvent({ event: "next", default: "/" });

			return;
		}

		set(saving, true);
		appState.pausePeriodicFetch();

		const result = (await track_reactivity_loss(updateBucketProperties()))();

		// Regardless of whether update succeeded or not, make sure settings are up-to-date.
		(await track_reactivity_loss(settings.fetch()))();

		if (strict_equals(false, result)) {
			set(saving, false);
			(await track_reactivity_loss(appState.resumePeriodicFetch()))();
			scrollNotificationsIntoView();

			return;
		}

		store_set(revalidatingSettings, true);

		const statePromise = appState.resumePeriodicFetch();

		// Block All Public Access changed.
		$$props.onRouteEvent({
			event: "bucket-security",
			data: {
				blockPublicAccess: $settings()["block-public-access"],
				objectOwnershipEnforced: $settings()["object-ownership-enforced"]
			},
			default: "/"
		});

		// Just make sure periodic state fetch promise is done with,
		// even though we don't really care about it.
		(await track_reactivity_loss(statePromise))();

		store_set(revalidatingSettings, false);
	}

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => SubPage($$anchor, {
			name: 'bapa-settings',
			route: '/storage/security',
			children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root_14();
				var node = first_child(fragment_1);

				add_svelte_meta(
					() => Panel(node, {
						class: 'toggle-header',
						get heading() {
							return $strings().block_public_access_title;
						},
						toggleName: 'block-public-access',
						helpKey: 'block-public-access',
						multi: true,
						get toggle() {
							return get$1(blockPublicAccess);
						},

						set toggle($$value) {
							set(blockPublicAccess, $$value, true);
						},

						children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
							var fragment_2 = root_6$1();
							var node_1 = first_child(fragment_2);

							add_svelte_meta(
								() => PanelRow(node_1, {
									class: 'body flex-column',
									children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
										var fragment_3 = comment();
										var node_2 = first_child(fragment_3);

										{
											var consequent = ($$anchor) => {
												var fragment_4 = root$h();
												var p = first_child(fragment_4);

												html(p, () => $strings().block_public_access_enabled_setup_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 229, 7]);
												reset(p);

												var p_1 = sibling(p, 2);
												var node_3 = child(p_1);

												html(node_3, () => $delivery_provider().block_public_access_enabled_unsupported_setup_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 230, 7]);

												var node_4 = sibling(node_3, 2);

												html(node_4, () => $storage_provider().block_public_access_enabled_unsupported_setup_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 230, 85]);
												reset(p_1);
												root$h.hydrate_assign_locations(fragment_4);
												append($$anchor, fragment_4);
											};

											var consequent_1 = ($$anchor) => {
												var fragment_5 = root_1$7();
												var p_2 = first_child(fragment_5);

												html(p_2, () => $strings().block_public_access_enabled_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 232, 7]);
												reset(p_2);

												var p_3 = sibling(p_2, 2);
												var node_5 = child(p_3);

												html(node_5, () => $delivery_provider().block_public_access_enabled_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 233, 7]);

												var node_6 = sibling(node_5, 2);

												html(node_6, () => $storage_provider().block_public_access_enabled_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 233, 77]);
												reset(p_3);
												root_1$7.hydrate_assign_locations(fragment_5);
												append($$anchor, fragment_5);
											};

											var consequent_2 = ($$anchor) => {
												var fragment_6 = root_2$5();
												var p_4 = first_child(fragment_6);

												html(p_4, () => $strings().block_public_access_enabled_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 235, 7]);
												reset(p_4);

												var p_5 = sibling(p_4, 2);
												var node_7 = child(p_5);

												html(node_7, () => $delivery_provider().block_public_access_enabled_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 236, 7]);

												var node_8 = sibling(node_7, 2);

												html(node_8, () => $storage_provider().block_public_access_enabled_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 236, 79]);
												reset(p_5);
												root_2$5.hydrate_assign_locations(fragment_6);
												append($$anchor, fragment_6);
											};

											var consequent_3 = ($$anchor) => {
												var fragment_7 = root_3$1();
												var p_6 = first_child(fragment_7);

												html(p_6, () => $strings().block_public_access_disabled_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 238, 7]);
												reset(p_6);

												var p_7 = sibling(p_6, 2);
												var node_9 = child(p_7);

												html(node_9, () => $delivery_provider().block_public_access_disabled_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 239, 7]);

												var node_10 = sibling(node_9, 2);

												html(node_10, () => $storage_provider().block_public_access_disabled_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 239, 78]);
												reset(p_7);
												root_3$1.hydrate_assign_locations(fragment_7);
												append($$anchor, fragment_7);
											};

											var alternate = ($$anchor) => {
												var fragment_8 = root_4$1();
												var p_8 = first_child(fragment_8);

												html(p_8, () => $strings().block_public_access_disabled_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 241, 7]);
												reset(p_8);

												var p_9 = sibling(p_8, 2);
												var node_11 = child(p_9);

												html(node_11, () => $delivery_provider().block_public_access_disabled_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 242, 7]);

												var node_12 = sibling(node_11, 2);

												html(node_12, () => $storage_provider().block_public_access_disabled_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 242, 80]);
												reset(p_9);
												root_4$1.hydrate_assign_locations(fragment_8);
												append($$anchor, fragment_8);
											};

											add_svelte_meta(
												() => if_block(node_2, ($$render) => {
													if (get$1(initialSetup) && $current_settings()["block-public-access"] && !$delivery_provider().block_public_access_supported) $$render(consequent); else if ($current_settings()["block-public-access"] && $delivery_provider().block_public_access_supported) $$render(consequent_1, 1); else if ($current_settings()["block-public-access"] && !$delivery_provider().block_public_access_supported) $$render(consequent_2, 2); else if (!$current_settings()["block-public-access"] && $delivery_provider().block_public_access_supported) $$render(consequent_3, 3); else $$render(alternate, -1);
												}),
												'if',
												SecuritySubPage,
												228,
												3
											);
										}

										append($$anchor, fragment_3);
									}),
									$$slots: { default: true }
								}),
								'component',
								SecuritySubPage,
								227,
								2,
								{ componentTag: 'PanelRow' }
							);

							var node_13 = sibling(node_1, 2);

							{
								var consequent_4 = ($$anchor) => {
									var div = root_5$1();
									var node_14 = child(div);

									add_svelte_meta(
										() => PanelRow(node_14, {
											class: 'body flex-column toggle-reveal',
											footer: true,
											children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
												{
													let $0 = user_derived(() => $needs_refresh() || $settingsLocked());

													add_svelte_meta(
														() => Checkbox($$anchor, {
															name: 'confirm-setup-bapa-oai',
															get disabled() {
																return get$1($0);
															},

															get checked() {
																return get$1(bapaSetupConfirmed);
															},

															set checked($$value) {
																set(bapaSetupConfirmed, $$value, true);
															},

															children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
																var fragment_10 = comment();
																var node_15 = first_child(fragment_10);

																html(node_15, () => $delivery_provider().block_public_access_confirm_setup_prompt, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 248, 124]);
																append($$anchor, fragment_10);
															}),
															$$slots: { default: true }
														}),
														'component',
														SecuritySubPage,
														248,
														5,
														{ componentTag: 'Checkbox' }
													);
												}
											}),
											$$slots: { default: true }
										}),
										'component',
										SecuritySubPage,
										247,
										4,
										{ componentTag: 'PanelRow' }
									);

									reset(div);
									transition(3, div, () => slide);
									root_5$1.hydrate_assign_locations(div);
									append($$anchor, div);
								};

								add_svelte_meta(
									() => if_block(node_13, ($$render) => {
										if (!$current_settings()["block-public-access"] && get$1(blockPublicAccess) && $delivery_provider().block_public_access_supported) $$render(consequent_4);
									}),
									'if',
									SecuritySubPage,
									245,
									2
								);
							}

							append($$anchor, fragment_2);
						}),
						$$slots: { default: true }
					}),
					'component',
					SecuritySubPage,
					219,
					1,
					{ componentTag: 'Panel' }
				);

				var node_16 = sibling(node, 2);

				add_svelte_meta(
					() => Panel(node_16, {
						class: 'toggle-header',
						get heading() {
							return $strings().object_ownership_title;
						},
						toggleName: 'object-ownership-enforced',
						helpKey: 'object-ownership-enforced',
						multi: true,
						get toggle() {
							return get$1(objectOwnershipEnforced);
						},

						set toggle($$value) {
							set(objectOwnershipEnforced, $$value, true);
						},

						children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
							var fragment_11 = root_13();
							var node_17 = first_child(fragment_11);

							add_svelte_meta(
								() => PanelRow(node_17, {
									class: 'body flex-column',
									children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
										var fragment_12 = comment();
										var node_18 = first_child(fragment_12);

										{
											var consequent_5 = ($$anchor) => {
												var fragment_13 = root_7$1();
												var p_10 = first_child(fragment_13);

												html(p_10, () => $strings().object_ownership_enforced_setup_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 264, 7]);
												reset(p_10);

												var p_11 = sibling(p_10, 2);
												var node_19 = child(p_11);

												html(node_19, () => $delivery_provider().object_ownership_enforced_unsupported_setup_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 265, 7]);

												var node_20 = sibling(node_19, 2);

												html(node_20, () => $storage_provider().object_ownership_enforced_unsupported_setup_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 265, 83]);
												reset(p_11);
												root_7$1.hydrate_assign_locations(fragment_13);
												append($$anchor, fragment_13);
											};

											var consequent_6 = ($$anchor) => {
												var fragment_14 = root_8$1();
												var p_12 = first_child(fragment_14);

												html(p_12, () => $strings().object_ownership_enforced_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 267, 7]);
												reset(p_12);

												var p_13 = sibling(p_12, 2);
												var node_21 = child(p_13);

												html(node_21, () => $delivery_provider().object_ownership_enforced_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 268, 7]);

												var node_22 = sibling(node_21, 2);

												html(node_22, () => $storage_provider().object_ownership_enforced_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 268, 75]);
												reset(p_13);
												root_8$1.hydrate_assign_locations(fragment_14);
												append($$anchor, fragment_14);
											};

											var consequent_7 = ($$anchor) => {
												var fragment_15 = root_9$1();
												var p_14 = first_child(fragment_15);

												html(p_14, () => $strings().object_ownership_enforced_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 270, 7]);
												reset(p_14);

												var p_15 = sibling(p_14, 2);
												var node_23 = child(p_15);

												html(node_23, () => $delivery_provider().object_ownership_enforced_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 271, 7]);

												var node_24 = sibling(node_23, 2);

												html(node_24, () => $storage_provider().object_ownership_enforced_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 271, 77]);
												reset(p_15);
												root_9$1.hydrate_assign_locations(fragment_15);
												append($$anchor, fragment_15);
											};

											var consequent_8 = ($$anchor) => {
												var fragment_16 = root_10$1();
												var p_16 = first_child(fragment_16);

												html(p_16, () => $strings().object_ownership_not_enforced_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 273, 7]);
												reset(p_16);

												var p_17 = sibling(p_16, 2);
												var node_25 = child(p_17);

												html(node_25, () => $delivery_provider().object_ownership_not_enforced_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 274, 7]);

												var node_26 = sibling(node_25, 2);

												html(node_26, () => $storage_provider().object_ownership_not_enforced_supported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 274, 79]);
												reset(p_17);
												root_10$1.hydrate_assign_locations(fragment_16);
												append($$anchor, fragment_16);
											};

											var alternate_1 = ($$anchor) => {
												var fragment_17 = root_11();
												var p_18 = first_child(fragment_17);

												html(p_18, () => $strings().object_ownership_not_enforced_sub, true, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 276, 7]);
												reset(p_18);

												var p_19 = sibling(p_18, 2);
												var node_27 = child(p_19);

												html(node_27, () => $delivery_provider().object_ownership_not_enforced_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 277, 7]);

												var node_28 = sibling(node_27, 2);

												html(node_28, () => $storage_provider().object_ownership_not_enforced_unsupported_desc, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 277, 81]);
												reset(p_19);
												root_11.hydrate_assign_locations(fragment_17);
												append($$anchor, fragment_17);
											};

											add_svelte_meta(
												() => if_block(node_18, ($$render) => {
													if (get$1(initialSetup) && $current_settings()["object-ownership-enforced"] && !$delivery_provider().object_ownership_supported) $$render(consequent_5); else if ($current_settings()["object-ownership-enforced"] && $delivery_provider().object_ownership_supported) $$render(consequent_6, 1); else if ($current_settings()["object-ownership-enforced"] && !$delivery_provider().object_ownership_supported) $$render(consequent_7, 2); else if (!$current_settings()["object-ownership-enforced"] && $delivery_provider().object_ownership_supported) $$render(consequent_8, 3); else $$render(alternate_1, -1);
												}),
												'if',
												SecuritySubPage,
												263,
												3
											);
										}

										append($$anchor, fragment_12);
									}),
									$$slots: { default: true }
								}),
								'component',
								SecuritySubPage,
								262,
								2,
								{ componentTag: 'PanelRow' }
							);

							var node_29 = sibling(node_17, 2);

							{
								var consequent_9 = ($$anchor) => {
									var div_1 = root_12();
									var node_30 = child(div_1);

									add_svelte_meta(
										() => PanelRow(node_30, {
											class: 'body flex-column toggle-reveal',
											children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
												{
													let $0 = user_derived(() => $needs_refresh() || $settingsLocked());

													add_svelte_meta(
														() => Checkbox($$anchor, {
															name: 'confirm-setup-ooe-oai',
															get disabled() {
																return get$1($0);
															},

															get checked() {
																return get$1(ooeSetupConfirmed);
															},

															set checked($$value) {
																set(ooeSetupConfirmed, $$value, true);
															},

															children: wrap_snippet(SecuritySubPage, ($$anchor, $$slotProps) => {
																var fragment_19 = comment();
																var node_31 = first_child(fragment_19);

																html(node_31, () => $delivery_provider().object_ownership_confirm_setup_prompt, void 0, void 0, void 0, void 0, [SecuritySubPage[FILENAME], 283, 122]);
																append($$anchor, fragment_19);
															}),
															$$slots: { default: true }
														}),
														'component',
														SecuritySubPage,
														283,
														5,
														{ componentTag: 'Checkbox' }
													);
												}
											}),
											$$slots: { default: true }
										}),
										'component',
										SecuritySubPage,
										282,
										4,
										{ componentTag: 'PanelRow' }
									);

									reset(div_1);
									transition(3, div_1, () => slide);
									root_12.hydrate_assign_locations(div_1);
									append($$anchor, div_1);
								};

								add_svelte_meta(
									() => if_block(node_29, ($$render) => {
										if (!$current_settings()["object-ownership-enforced"] && get$1(objectOwnershipEnforced) && $delivery_provider().object_ownership_supported) $$render(consequent_9);
									}),
									'if',
									SecuritySubPage,
									280,
									2
								);
							}

							append($$anchor, fragment_11);
						}),
						$$slots: { default: true }
					}),
					'component',
					SecuritySubPage,
					254,
					1,
					{ componentTag: 'Panel' }
				);

				var node_32 = sibling(node_16, 2);

				add_svelte_meta(
					() => BackNextButtonsRow(node_32, {
						onNext: handleNext,
						get nextText() {
							return get$1(nextText);
						},

						get nextDisabled() {
							return get$1(nextDisabled);
						}
					}),
					'component',
					SecuritySubPage,
					289,
					1,
					{ componentTag: 'BackNextButtonsRow' }
				);

				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		SecuritySubPage,
		218,
		0,
		{ componentTag: 'SubPage' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

DeliveryPage[FILENAME] = 'ui/components/DeliveryPage.svelte';

var root$g = add_locations(from_html(`<div class="row"><!> <p class="speed"></p> <p class="private-media"></p> <!></div>`), DeliveryPage[FILENAME], [[163, 6, [[171, 7], [172, 7]]]]);
var root_1$6 = add_locations(from_html(`<input type="text" class="cdn-name" id="cdn-name" name="cdn-name" minlength="4"/>`), DeliveryPage[FILENAME], [[183, 5]]);
var root_2$4 = add_locations(from_html(`<!> <h2 class="page-title"> </h2> <div class="delivery-provider-settings-page wrapper"><!> <!> <!></div>`, 1), DeliveryPage[FILENAME], [[156, 1], [158, 1]]);

function DeliveryPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, DeliveryPage);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const $defined_settings = () => (
		validate_store(defined_settings, 'defined_settings'),
		store_get(defined_settings, '$defined_settings', $$stores)
	);

	const $needs_refresh = () => (
		validate_store(needs_refresh, 'needs_refresh'),
		store_get(needs_refresh, '$needs_refresh', $$stores)
	);

	const $delivery_provider = () => (
		validate_store(delivery_provider, 'delivery_provider'),
		store_get(delivery_provider, '$delivery_provider', $$stores)
	);

	const $settingsLocked = () => (
		validate_store(settingsLocked, 'settingsLocked'),
		store_get(settingsLocked, '$settingsLocked', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $delivery_providers = () => (
		validate_store(delivery_providers, 'delivery_providers'),
		store_get(delivery_providers, '$delivery_providers', $$stores)
	);

	const $storage_provider = () => (
		validate_store(storage_provider, 'storage_provider'),
		store_get(storage_provider, '$storage_provider', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "delivery-provider");

	// Let all child components know if settings are currently locked.
	setContext("settingsLocked", settingsLocked);

	// As this page does not directly alter the settings store until done,
	// we need to keep track of any changes made elsewhere and prompt
	// the user to refresh the page.
	let saving = tag(state(false), 'saving');

	const previousSettings = { ...$current_settings() };
	const previousDefines = { ...$defined_settings() };

	user_pre_effect(() => {
		store_set(needs_refresh, $needs_refresh() || needsRefresh(get$1(saving), previousSettings, $current_settings(), previousDefines, $defined_settings()));
	});

	// Start with a copy of the current delivery provider.
	let deliveryProvider = tag(state(proxy({ ...$delivery_provider() })), 'deliveryProvider');

	let defined = tag(user_derived(() => $defined_settings().includes("delivery-provider")), 'defined');
	let disabled = tag(user_derived(() => get$1(defined) || $settingsLocked()), 'disabled');
	let serviceName = tag(state(proxy($settings()["delivery-provider-service-name"])), 'serviceName');
	let serviceNameDefined = tag(user_derived(() => $defined_settings().includes("delivery-provider-service-name")), 'serviceNameDefined');
	let serviceNameDisabled = tag(user_derived(() => get$1(serviceNameDefined) || $settingsLocked()), 'serviceNameDisabled');

	/**
	 * Returns an array of delivery providers that can be used with the currently configured storage provider.
	 *
	 * @return {array}
	 */
	function supportedDeliveryProviders() {
		return Object.values($delivery_providers()).filter((provider) => strict_equals(provider.supported_storage_providers.length, 0) || provider.supported_storage_providers.includes($storage_provider().provider_key_name));
	}

	/**
	 * Determines whether the Next button should be disabled or not and returns a suitable reason.
	 *
	 * @param {Object} provider
	 * @param {string} providerName
	 * @param {boolean} settingsLocked
	 * @param {boolean} needsRefresh
	 *
	 * @return {string}
	 */
	function getNextDisabledMessage(provider, providerName, settingsLocked, needsRefresh) {
		let message = "";

		if (settingsLocked || needsRefresh) {
			message = $strings().settings_locked;
		} else if (provider.provider_service_name_override_allowed && providerName.trim().length < 1) {
			message = $strings().no_delivery_provider_name;
		} else if (provider.provider_service_name_override_allowed && providerName.trim().length < 4) {
			message = $strings().delivery_provider_name_short;
		} else if (strict_equals(get$1(deliveryProvider).provider_key_name, $delivery_provider().provider_key_name) && strict_equals(providerName, $settings()["delivery-provider-service-name"])) {
			message = $strings().nothing_to_save;
		}

		return message;
	}

	let nextDisabledMessage = tag(user_derived(() => getNextDisabledMessage(get$1(deliveryProvider), get$1(serviceName), $settingsLocked(), $needs_refresh())), 'nextDisabledMessage');

	/**
	 * Handles choosing a different delivery provider.
	 *
	 * @param {Object} provider
	 */
	function handleChooseProvider(provider) {
		if (get$1(disabled)) {
			return;
		}

		set(deliveryProvider, provider, true);
	}

	/**
	 * Handles a Next button click.
	 *
	 * @return {Promise<void>}
	 */
	async function handleNext() {
		set(saving, true);
		appState.pausePeriodicFetch();
		store_mutate(settings, untrack($settings)["delivery-provider"] = get$1(deliveryProvider).provider_key_name, untrack($settings));
		store_mutate(settings, untrack($settings)["delivery-provider-service-name"] = get$1(serviceName), untrack($settings));

		const result = (await track_reactivity_loss(settings.save()))();

		// If something went wrong, don't move onto next step.
		if (result.hasOwnProperty("saved") && !result.saved) {
			settings.reset();
			set(saving, false);
			(await track_reactivity_loss(appState.resumePeriodicFetch()))();
			scrollNotificationsIntoView();

			return;
		}

		store_set(revalidatingSettings, true);

		const statePromise = appState.resumePeriodicFetch();

		$$props.onRouteEvent({
			event: "settings.save",
			data: result,
			default: "/media/delivery"
		});

		// Just make sure periodic state fetch promise is done with,
		// even though we don't really care about it.
		(await track_reactivity_loss(statePromise))();

		store_set(revalidatingSettings, false);
	}

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Page($$anchor, {
			get name() {
				return name();
			},
			subpage: true,
			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(DeliveryPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root_2$4();
				var node = first_child(fragment_1);

				add_svelte_meta(
					() => Notifications(node, {
						get tab() {
							return name();
						},
						tabParent: 'media'
					}),
					'component',
					DeliveryPage,
					155,
					1,
					{ componentTag: 'Notifications' }
				);

				var h2 = sibling(node, 2);
				var text = only_child(h2, true);
				var div = sibling(h2, 2);
				var node_1 = child(div);

				add_svelte_meta(
					() => Panel(node_1, {
						get heading() {
							return $strings().select_delivery_provider_title;
						},

						get defined() {
							return get$1(defined);
						},
						multi: true,
						children: wrap_snippet(DeliveryPage, ($$anchor, $$slotProps) => {
							add_svelte_meta(
								() => PanelRow($$anchor, {
									class: 'body flex-column delivery-provider-buttons',
									children: wrap_snippet(DeliveryPage, ($$anchor, $$slotProps) => {
										var fragment_3 = comment();
										var node_2 = first_child(fragment_3);

										add_svelte_meta(
											() => each(node_2, 17, supportedDeliveryProviders, index, ($$anchor, provider) => {
												var fragment_4 = comment();
												var node_3 = first_child(fragment_4);

												{
													var consequent = ($$anchor) => {
														var div_1 = root$g();
														var node_4 = child(div_1);

														{
															let $0 = user_derived(() => strict_equals(get$1(provider).provider_key_name, get$1(deliveryProvider).provider_key_name));

															add_svelte_meta(
																() => TabButton(node_4, {
																	get active() {
																		return get$1($0);
																	},

																	get disabled() {
																		return get$1(disabled);
																	},

																	get icon() {
																		return get$1(provider).icon;
																	},

																	get text() {
																		return get$1(provider).default_provider_service_name;
																	},

																	onclick: (event) => {
																		event.preventDefault();
																		handleChooseProvider(get$1(provider));
																	}
																}),
																'component',
																DeliveryPage,
																164,
																7,
																{ componentTag: 'TabButton' }
															);
														}

														var p = sibling(node_4, 2);

														html(p, () => get$1(provider).edge_server_support_desc, true, void 0, void 0, void 0, [DeliveryPage[FILENAME], 171, 24]);
														reset(p);

														var p_1 = sibling(p, 2);

														html(p_1, () => get$1(provider).signed_urls_support_desc, true, void 0, void 0, void 0, [DeliveryPage[FILENAME], 172, 32]);
														reset(p_1);

														var node_5 = sibling(p_1, 2);

														add_svelte_meta(
															() => HelpButton(node_5, {
																get url() {
																	return get$1(provider).provider_service_quick_start_url;
																},

																get desc() {
																	return $strings().view_quick_start_guide;
																}
															}),
															'component',
															DeliveryPage,
															173,
															7,
															{ componentTag: 'HelpButton' }
														);

														reset(div_1);
														root$g.hydrate_assign_locations(div_1);
														append($$anchor, div_1);
													};

													add_svelte_meta(
														() => if_block(node_3, ($$render) => {
															if (!get$1(provider).is_deprecated || strict_equals(get$1(provider).provider_key_name, get$1(deliveryProvider).provider_key_name)) $$render(consequent);
														}),
														'if',
														DeliveryPage,
														162,
														5
													);
												}

												append($$anchor, fragment_4);
											}),
											'each',
											DeliveryPage,
											161,
											4
										);

										append($$anchor, fragment_3);
									}),
									$$slots: { default: true }
								}),
								'component',
								DeliveryPage,
								160,
								3,
								{ componentTag: 'PanelRow' }
							);
						}),
						$$slots: { default: true }
					}),
					'component',
					DeliveryPage,
					159,
					2,
					{ componentTag: 'Panel' }
				);

				var node_6 = sibling(node_1, 2);

				{
					var consequent_1 = ($$anchor) => {
						add_svelte_meta(
							() => Panel($$anchor, {
								get heading() {
									return $strings().enter_other_cdn_name_title;
								},

								get defined() {
									return get$1(serviceNameDefined);
								},
								multi: true,
								children: wrap_snippet(DeliveryPage, ($$anchor, $$slotProps) => {
									add_svelte_meta(
										() => PanelRow($$anchor, {
											class: 'body flex-column',
											children: wrap_snippet(DeliveryPage, ($$anchor, $$slotProps) => {
												var input = root_1$6();

												remove_input_defaults(input);

												template_effect(() => {
													set_attribute(input, 'placeholder', $strings().enter_other_cdn_name_placeholder);
													input.disabled = get$1(serviceNameDisabled);
												});

												bind_value(
													input,
													function get() {
														return get$1(serviceName);
													},
													function set$1($$value) {
														set(serviceName, $$value);
													}
												);

												root_1$6.hydrate_assign_locations(input);
												append($$anchor, input);
											}),
											$$slots: { default: true }
										}),
										'component',
										DeliveryPage,
										182,
										4,
										{ componentTag: 'PanelRow' }
									);
								}),
								$$slots: { default: true }
							}),
							'component',
							DeliveryPage,
							181,
							3,
							{ componentTag: 'Panel' }
						);
					};

					add_svelte_meta(
						() => if_block(node_6, ($$render) => {
							if (get$1(deliveryProvider).provider_service_name_override_allowed) $$render(consequent_1);
						}),
						'if',
						DeliveryPage,
						180,
						2
					);
				}

				var node_7 = sibling(node_6, 2);

				add_svelte_meta(
					() => BackNextButtonsRow(node_7, {
						onNext: handleNext,
						get nextText() {
							return $strings().save_delivery_provider;
						},

						get nextDisabled() {
							return get$1(nextDisabledMessage);
						},

						get nextTitle() {
							return get$1(nextDisabledMessage);
						}
					}),
					'component',
					DeliveryPage,
					197,
					2,
					{ componentTag: 'BackNextButtonsRow' }
				);

				reset(div);
				template_effect(() => set_text(text, $strings().delivery_title));
				root_2$4.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		DeliveryPage,
		154,
		0,
		{ componentTag: 'Page' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

// Default pages, having a title means inclusion in main tabs.
// NOTE: get() only resolves after initialization, hence arrow functions for getting titles.
const defaultPages = [
	{
		position: 0,
		name: "media-library",
		title: () => get( strings ).media_tab_title,
		nav: true,
		route: "/",
		routeMatcher: /^\/(media\/.*)*$/,
		component: MediaPage,
		default: true
	},
	{
		position: 200,
		name: "storage",
		route: "/storage/*",
		component: StoragePage
	},
	{
		position: 210,
		name: "storage-provider",
		title: () => get( strings ).storage_provider_tab_title,
		subNav: true,
		route: "/storage/provider",
		component: StorageProviderSubPage,
		default: true,
		events: {
			"page.initial.settings": ( data ) => {
				// We need Storage Provider credentials for some pages to be useful.
				if ( data.hasOwnProperty( "location" ) && get( needs_access_keys ) && !get( is_plugin_setup ) ) {
					for ( const prefix of ["/storage", "/media", "/delivery"] ) {
						if ( data.location.startsWith( prefix ) ) {
							return true;
						}
					}

					return data.location === "/";
				}

				return false;
			}
		}
	},
	{
		position: 220,
		name: "bucket",
		title: () => get( strings ).bucket_tab_title,
		subNav: true,
		route: "/storage/bucket",
		component: BucketSettingsSubPage,
		enabled: () => {
			return !get( needs_access_keys );
		},
		events: {
			"page.initial.settings": ( data ) => {
				// We need a bucket and region to have been verified before some pages are useful.
				if ( data.hasOwnProperty( "location" ) && !get( needs_access_keys ) && !get( is_plugin_setup ) ) {
					for ( const prefix of ["/storage", "/media", "/delivery"] ) {
						if ( data.location.startsWith( prefix ) ) {
							return true;
						}
					}

					return data.location === "/";
				}

				return false;
			},
			"settings.save": ( data ) => {
				// If currently in /storage/provider route, bucket is always next, assuming storage provider set up correctly.
				return get( location$1 ) === "/storage/provider" && !get( needs_access_keys );
			}
		}
	},
	{
		position: 230,
		name: "security",
		title: () => get( strings ).security_tab_title,
		subNav: true,
		route: "/storage/security",
		component: SecuritySubPage,
		enabled: () => {
			return get( is_plugin_setup_with_credentials ) && !get( storage_provider ).requires_acls;
		},
		events: {
			"settings.save": ( data ) => {
				// If currently in /storage/bucket route,
				// and storage provider does not require ACLs,
				// and bucket wasn't just created during initial set up
				// with delivery provider compatible access control,
				// then security is next.
				if (
					get( location$1 ) === "/storage/bucket" &&
					get( is_plugin_setup_with_credentials ) &&
					!get( storage_provider ).requires_acls &&
					(
						!data.hasOwnProperty( "bucketSource" ) || // unexpected data issue
						data.bucketSource !== "new" || // bucket not created
						!data.hasOwnProperty( "initialSettings" ) || // unexpected data issue
						!data.initialSettings.hasOwnProperty( "bucket" ) || // unexpected data issue
						data.initialSettings.bucket.length > 0 || // bucket previously set
						!data.hasOwnProperty( "settings" ) || // unexpected data issue
						!data.settings.hasOwnProperty( "use-bucket-acls" ) || // unexpected data issue
						(
							!data.settings[ "use-bucket-acls" ] && // bucket not using ACLs ...
							get( delivery_provider ).requires_acls // ... but delivery provider needs ACLs
						)
					)
				) {
					return true;
				}

				return false;
			}
		}
	},
	{
		position: 300,
		name: "delivery",
		route: "/delivery/*",
		component: DeliveryPage
	},
];

Upsell[FILENAME] = 'ui/components/Upsell.svelte';

var root$f = add_locations(from_html(`<li class="svelte-1rikdvh"><img class="svelte-1rikdvh"/> <span> </span></li>`), Upsell[FILENAME], [[26, 4, [[27, 5], [28, 5]]]]);

var root_1$5 = add_locations(from_html(`<div class="branding"></div> <div class="content svelte-1rikdvh"><div class="heading svelte-1rikdvh"><!></div> <div class="description svelte-1rikdvh"><!></div> <div class="benefits svelte-1rikdvh"></div> <div class="call-to-action svelte-1rikdvh"><!> <div class="note svelte-1rikdvh"><!></div></div></div>`, 1), Upsell[FILENAME], [
	[14, 1],
	[15, 1, [[16, 2], [20, 2], [24, 2], [33, 2, [[35, 3]]]]]
]);

function Upsell($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Upsell);

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Panel($$anchor, {
			name: 'upsell',
			class: 'upsell-panel',
			children: wrap_snippet(Upsell, ($$anchor, $$slotProps) => {
				var fragment_1 = root_1$5();
				var div = sibling(first_child(fragment_1), 2);
				var div_1 = child(div);
				var node = child(div_1);

				add_svelte_meta(() => snippet(node, () => $$props.heading ?? noop), 'render', Upsell, 17, 3, { snippetName: 'heading' });
				reset(div_1);

				var div_2 = sibling(div_1, 2);
				var node_1 = child(div_2);

				add_svelte_meta(() => snippet(node_1, () => $$props.description ?? noop), 'render', Upsell, 21, 3, { snippetName: 'description' });
				reset(div_2);

				var div_3 = sibling(div_2, 2);

				add_svelte_meta(
					() => each(div_3, 21, () => $$props.benefits, index, ($$anchor, benefit) => {
						var li = root$f();
						var img = child(li);
						var span = sibling(img, 2);
						var text = only_child(span, true);

						reset(li);

						template_effect(() => {
							set_attribute(img, 'src', get$1(benefit).icon);
							set_attribute(img, 'alt', get$1(benefit).alt);
							set_text(text, get$1(benefit).text);
						});

						root$f.hydrate_assign_locations(li);
						append($$anchor, li);
					}),
					'each',
					Upsell,
					25,
					3
				);

				reset(div_3);

				var div_4 = sibling(div_3, 2);
				var node_2 = child(div_4);

				add_svelte_meta(() => snippet(node_2, () => $$props.call_to_action ?? noop), 'render', Upsell, 34, 3, { snippetName: 'call_to_action' });

				var div_5 = sibling(node_2, 2);
				var node_3 = child(div_5);

				add_svelte_meta(() => snippet(node_3, () => $$props.call_to_action_note ?? noop), 'render', Upsell, 36, 4, { snippetName: 'call_to_action_note' });
				reset(div_5);
				reset(div_4);
				reset(div);
				root_1$5.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		Upsell,
		13,
		0,
		{ componentTag: 'Panel' }
	);

	return pop($$exports);
}

AssetsUpgrade[FILENAME] = 'ui/components/AssetsUpgrade.svelte';

var root$e = add_locations(from_html(`<div> </div>`), AssetsUpgrade[FILENAME], [[26, 2]]);
var root_1$4 = add_locations(from_html(`<div></div>`), AssetsUpgrade[FILENAME], [[30, 2]]);
var root_2$3 = add_locations(from_html(`<a class="button btn-lg btn-primary"><img alt="stars icon" style="margin-right: 5px;"/> </a>`), AssetsUpgrade[FILENAME], [[34, 2, [[35, 3]]]]);

function AssetsUpgrade($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, AssetsUpgrade);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	let benefits = [
		{
			icon: $urls().assets + "img/icon/fonts.svg",
			alt: "js icon",
			text: $strings().assets_upsell_benefits.js
		},

		{
			icon: $urls().assets + "img/icon/css.svg",
			alt: "css icon",
			text: $strings().assets_upsell_benefits.css
		},

		{
			icon: $urls().assets + "img/icon/fonts.svg",
			alt: "fonts icon",
			text: $strings().assets_upsell_benefits.fonts
		}
	];

	var $$exports = { ...legacy_api() };

	init();

	{
		const heading = wrap_snippet(AssetsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var div = root$e();
			var text = only_child(div, true);

			template_effect(() => set_text(text, $strings().assets_upsell_heading));
			root$e.hydrate_assign_locations(div);
			append($$anchor, div);
		});

		const description = wrap_snippet(AssetsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var div_1 = root_1$4();

			html(div_1, () => $strings().assets_upsell_description, true, void 0, void 0, void 0, [AssetsUpgrade[FILENAME], 30, 7]);
			reset(div_1);
			root_1$4.hydrate_assign_locations(div_1);
			append($$anchor, div_1);
		});

		const call_to_action = wrap_snippet(AssetsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var a = root_2$3();
			var img = child(a);
			var text_1 = sibling(img);

			reset(a);

			template_effect(() => {
				set_attribute(a, 'href', $urls().upsell_discount_assets);
				set_attribute(img, 'src', $urls().assets + "img/icon/stars.svg");
				set_text(text_1, ` ${$strings().assets_upsell_cta ?? ''}`);
			});

			root_2$3.hydrate_assign_locations(a);
			append($$anchor, a);
		});

		add_svelte_meta(
			() => Upsell($$anchor, {
				get benefits() {
					return benefits;
				},
				heading,
				description,
				call_to_action,
				$$slots: { heading: true, description: true, call_to_action: true }
			}),
			'component',
			AssetsUpgrade,
			24,
			0,
			{ componentTag: 'Upsell' }
		);
	}

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

AssetsPage[FILENAME] = 'ui/components/AssetsPage.svelte';

var root$d = add_locations(from_html(`<h2 class="page-title"> </h2> <!>`, 1), AssetsPage[FILENAME], [[17, 1]]);

function AssetsPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, AssetsPage);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "assets");

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Page($$anchor, {
			get name() {
				return name();
			},

			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(AssetsPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root$d();
				var h2 = first_child(fragment_1);
				var text = only_child(h2, true);
				var node = sibling(h2, 2);

				add_svelte_meta(() => AssetsUpgrade(node, {}), 'component', AssetsPage, 18, 1, { componentTag: 'AssetsUpgrade' });
				template_effect(() => set_text(text, $strings().assets_title));
				root$d.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		AssetsPage,
		16,
		0,
		{ componentTag: 'Page' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

ToolsUpgrade[FILENAME] = 'ui/components/ToolsUpgrade.svelte';

var root$c = add_locations(from_html(`<div> </div>`), ToolsUpgrade[FILENAME], [[31, 2]]);
var root_1$3 = add_locations(from_html(`<div></div>`), ToolsUpgrade[FILENAME], [[35, 2]]);
var root_2$2 = add_locations(from_html(`<a class="button btn-lg btn-primary"><img alt="stars icon" style="margin-right: 5px;"/> </a>`), ToolsUpgrade[FILENAME], [[39, 2, [[40, 3]]]]);

function ToolsUpgrade($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, ToolsUpgrade);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	let benefits = [
		{
			icon: $urls().assets + "img/icon/offload-remaining.svg",
			alt: "offload icon",
			text: $strings().tools_upsell_benefits.offload
		},

		{
			icon: $urls().assets + "img/icon/download.svg",
			alt: "download icon",
			text: $strings().tools_upsell_benefits.download
		},

		{
			icon: $urls().assets + "img/icon/remove-from-bucket.svg",
			alt: "remove from bucket icon",
			text: $strings().tools_upsell_benefits.remove_bucket
		},

		{
			icon: $urls().assets + "img/icon/remove-from-server.svg",
			alt: "remove from server icon",
			text: $strings().tools_upsell_benefits.remove_server
		}
	];

	var $$exports = { ...legacy_api() };

	init();

	{
		const heading = wrap_snippet(ToolsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var div = root$c();
			var text = only_child(div, true);

			template_effect(() => set_text(text, $strings().tools_upsell_heading));
			root$c.hydrate_assign_locations(div);
			append($$anchor, div);
		});

		const description = wrap_snippet(ToolsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var div_1 = root_1$3();

			html(div_1, () => $strings().tools_upsell_description, true, void 0, void 0, void 0, [ToolsUpgrade[FILENAME], 35, 7]);
			reset(div_1);
			root_1$3.hydrate_assign_locations(div_1);
			append($$anchor, div_1);
		});

		const call_to_action = wrap_snippet(ToolsUpgrade, function ($$anchor) {
			validate_snippet_args(...arguments);

			var a = root_2$2();
			var img = child(a);
			var text_1 = sibling(img);

			reset(a);

			template_effect(() => {
				set_attribute(a, 'href', $urls().upsell_discount_tools);
				set_attribute(img, 'src', $urls().assets + "img/icon/stars.svg");
				set_text(text_1, ` ${$strings().tools_upsell_cta ?? ''}`);
			});

			root_2$2.hydrate_assign_locations(a);
			append($$anchor, a);
		});

		add_svelte_meta(
			() => Upsell($$anchor, {
				get benefits() {
					return benefits;
				},
				heading,
				description,
				call_to_action,
				$$slots: { heading: true, description: true, call_to_action: true }
			}),
			'component',
			ToolsUpgrade,
			29,
			0,
			{ componentTag: 'Upsell' }
		);
	}

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

ToolsPage[FILENAME] = 'ui/components/ToolsPage.svelte';

var root$b = add_locations(from_html(`<!> <h2 class="page-title"> </h2> <!>`, 1), ToolsPage[FILENAME], [[19, 1]]);

function ToolsPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, ToolsPage);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "tools");

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Page($$anchor, {
			get name() {
				return name();
			},

			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(ToolsPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root$b();
				var node = first_child(fragment_1);

				add_svelte_meta(
					() => Notifications(node, {
						get tab() {
							return name();
						}
					}),
					'component',
					ToolsPage,
					18,
					1,
					{ componentTag: 'Notifications' }
				);

				var h2 = sibling(node, 2);
				var text = only_child(h2, true);
				var node_1 = sibling(h2, 2);

				add_svelte_meta(() => ToolsUpgrade(node_1, {}), 'component', ToolsPage, 20, 1, { componentTag: 'ToolsUpgrade' });
				template_effect(() => set_text(text, $strings().tools_title));
				root$b.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		ToolsPage,
		17,
		0,
		{ componentTag: 'Page' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

SupportPage[FILENAME] = 'ui/components/SupportPage.svelte';

var root$a = add_locations(from_html(`<h2 class="page-title"> </h2>`), SupportPage[FILENAME], [[39, 2]]);
var root_1$2 = add_locations(from_html(`<div class="lite-support"><p></p> <p></p> <p></p> <p></p></div>`), SupportPage[FILENAME], [[50, 5, [[51, 6], [52, 6], [53, 6], [54, 6]]]]);

var root_2$1 = add_locations(from_html(`<!> <!> <div class="support-page wrapper"><!> <div class="columns"><div class="support-form"><!> <div class="diagnostic-info"><hr/> <h2 class="page-title"> </h2> <pre> </pre> <a class="button btn-md btn-outline"> </a></div></div> <!></div></div>`, 1), SupportPage[FILENAME], [
	[
		41,
		1,
		[
			[
				45,
				2,
				[[46, 3, [[58, 4, [[59, 5], [60, 5], [61, 5], [62, 5]]]]]]
			]
		]
	]
]);

function SupportPage($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, SupportPage);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $config = () => (
		validate_store(config, 'config'),
		store_get(config, '$config', $$stores)
	);

	const $diagnostics = () => (
		validate_store(diagnostics, 'diagnostics'),
		store_get(diagnostics, '$diagnostics', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {string} [name]
	 * @property {any} [title]
	 * @property {import("svelte").Snippet} [header]
	 * @property {import("svelte").Snippet} [content]
	 * @property {import("svelte").Snippet} [footer]
	 * @property {function} [onRouteEvent]
	 */
	/** @type {Props} */
	let name = prop($$props, 'name', 3, "support"),
		title = prop($$props, 'title', 19, () => $strings().support_tab_title);

	onMount(async () => {
		const json = (await track_reactivity_loss(api.get("diagnostics", {})))();

		if (json.hasOwnProperty("diagnostics")) {
			store_mutate(config, untrack($config).diagnostics = json.diagnostics, untrack($config));
		}
	});

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Page($$anchor, {
			get name() {
				return name();
			},

			get onRouteEvent() {
				return $$props.onRouteEvent;
			},

			children: wrap_snippet(SupportPage, ($$anchor, $$slotProps) => {
				var fragment_1 = root_2$1();
				var node = first_child(fragment_1);

				add_svelte_meta(
					() => Notifications(node, {
						get tab() {
							return name();
						}
					}),
					'component',
					SupportPage,
					37,
					1,
					{ componentTag: 'Notifications' }
				);

				var node_1 = sibling(node, 2);

				{
					var consequent = ($$anchor) => {
						var h2 = root$a();
						var text = only_child(h2, true);

						template_effect(() => set_text(text, title()));
						root$a.hydrate_assign_locations(h2);
						append($$anchor, h2);
					};

					add_svelte_meta(
						() => if_block(node_1, ($$render) => {
							if (title()) $$render(consequent);
						}),
						'if',
						SupportPage,
						38,
						1
					);
				}

				var div = sibling(node_1, 2);
				var node_2 = child(div);

				add_svelte_meta(() => snippet(node_2, () => $$props.header ?? noop), 'render', SupportPage, 43, 2, { snippetName: 'header' });

				var div_1 = sibling(node_2, 2);
				var div_2 = child(div_1);
				var node_3 = child(div_2);

				{
					var consequent_1 = ($$anchor) => {
						var fragment_2 = comment();
						var node_4 = first_child(fragment_2);

						add_svelte_meta(() => snippet(node_4, () => $$props.content), 'render', SupportPage, 48, 5, { snippetName: 'content' });
						append($$anchor, fragment_2);
					};

					var alternate = ($$anchor) => {
						var div_3 = root_1$2();
						var p = child(div_3);

						html(p, () => $strings().no_support, true, void 0, void 0, void 0, [SupportPage[FILENAME], 51, 9]);
						reset(p);

						var p_1 = sibling(p, 2);

						html(p_1, () => $strings().community_support, true, void 0, void 0, void 0, [SupportPage[FILENAME], 52, 9]);
						reset(p_1);

						var p_2 = sibling(p_1, 2);

						html(p_2, () => $strings().upgrade_for_support, true, void 0, void 0, void 0, [SupportPage[FILENAME], 53, 9]);
						reset(p_2);

						var p_3 = sibling(p_2, 2);

						html(p_3, () => $strings().report_a_bug, true, void 0, void 0, void 0, [SupportPage[FILENAME], 54, 9]);
						reset(p_3);
						reset(div_3);
						root_1$2.hydrate_assign_locations(div_3);
						append($$anchor, div_3);
					};

					add_svelte_meta(
						() => if_block(node_3, ($$render) => {
							if ($$props.content) $$render(consequent_1); else $$render(alternate, -1);
						}),
						'if',
						SupportPage,
						47,
						4
					);
				}

				var div_4 = sibling(node_3, 2);
				var h2_1 = sibling(child(div_4), 2);
				var text_1 = only_child(h2_1, true);
				var pre = sibling(h2_1, 2);
				var text_2 = only_child(pre, true);
				var a = sibling(pre, 2);
				var text_3 = only_child(a, true);

				reset(div_4);
				reset(div_2);

				var node_5 = sibling(div_2, 2);

				add_svelte_meta(() => snippet(node_5, () => $$props.footer ?? noop), 'render', SupportPage, 66, 3, { snippetName: 'footer' });
				reset(div_1);
				reset(div);

				template_effect(() => {
					set_text(text_1, $strings().diagnostic_info_title);
					set_text(text_2, $diagnostics());
					set_attribute(a, 'href', $urls().download_diagnostics);
					set_text(text_3, $strings().download_diagnostics);
				});

				root_2$1.hydrate_assign_locations(fragment_1);
				append($$anchor, fragment_1);
			}),
			$$slots: { default: true }
		}),
		'component',
		SupportPage,
		36,
		0,
		{ componentTag: 'Page' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

/**
 * Adds Lite specific pages.
 */
function addPages() {
	pages.add(
		{
			position: 10,
			name: "assets",
			title: () => get( strings ).assets_tab_title,
			nav: true,
			route: "/assets",
			component: AssetsPage
		}
	);
	pages.add(
		{
			position: 20,
			name: "tools",
			title: () => get( strings ).tools_tab_title,
			nav: true,
			route: "/tools",
			component: ToolsPage
		}
	);
	pages.add(
		{
			position: 100,
			name: "support",
			title: () => get( strings ).support_tab_title,
			nav: true,
			route: "/support",
			component: SupportPage
		}
	);
}

const settingsNotifications = {
	/**
	 * Process local and server settings to return a new Map of inline notifications.
	 *
	 * @param {Map} notifications
	 * @param {Object} settings
	 * @param {Object} current_settings
	 * @param {Object} strings
	 *
	 * @return {Map<string, Map<string, Object>>} keyed by setting name, containing map of notification objects keyed by id.
	 */
	process: ( notifications, settings, current_settings, strings ) => {
		// remove-local-file
		if ( settings.hasOwnProperty( "remove-local-file" ) && settings[ "remove-local-file" ] ) {
			let entries = notifications.has( "remove-local-file" ) ? notifications.get( "remove-local-file" ) : new Map();

			if ( settings.hasOwnProperty( "serve-from-s3" ) && !settings[ "serve-from-s3" ] ) {
				if ( !entries.has( "lost-files-notice" ) ) {
					entries.set( "lost-files-notice", {
						inline: true,
						type: "error",
						heading: strings.lost_files_notice_heading,
						message: strings.lost_files_notice_message
					} );
				}
			} else {
				entries.delete( "lost-files-notice" );
			}

			// Show inline warning about potential compatibility issues
			// when turning on setting for the first time.
			if (
				!entries.has( "remove-local-file-notice" ) &&
				current_settings.hasOwnProperty( "remove-local-file" ) &&
				!current_settings[ "remove-local-file" ]
			) {
				entries.set( "remove-local-file-notice", {
					inline: true,
					type: "warning",
					message: strings.remove_local_file_message
				} );
			}

			notifications.set( "remove-local-file", entries );
		} else {
			notifications.delete( "remove-local-file" );
		}

		return notifications;
	}
};

Header[FILENAME] = 'ui/components/Header.svelte';

var root$9 = add_locations(from_html(`<div class="header"><div class="header-wrapper"><img class="medallion"/> <h1> </h1> <div class="licence"><!></div></div></div>`), Header[FILENAME], [[14, 0, [[15, 1, [[16, 2], [17, 2], [18, 2]]]]]]);

function Header($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Header);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $config = () => (
		validate_store(config, 'config'),
		store_get(config, '$config', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let header_img_url = tag(user_derived(() => $urls().assets + "img/brand/ome-medallion.svg"), 'header_img_url');

	var $$exports = { ...legacy_api() };
	var div = root$9();
	var div_1 = child(div);
	var img = child(div_1);
	var h1 = sibling(img, 2);
	var text = only_child(h1, true);
	var div_2 = sibling(h1, 2);
	var node = child(div_2);

	add_svelte_meta(() => snippet(node, () => $$props.children ?? noop), 'render', Header, 19, 3, { snippetName: 'children' });

	template_effect(() => {
		set_attribute(img, 'src', get$1(header_img_url));
		set_attribute(img, 'alt', `${$config().title ?? ''} logo`);
		set_text(text, $config().title);
	});

	root$9.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Settings[FILENAME] = 'ui/components/Settings.svelte';

var root$8 = from_html(`<!> <!> <!>`, 1);

function Settings($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Settings);

	const $config = () => (
		validate_store(config, 'config'),
		store_get(config, '$config', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [header] - These components can be overridden.
	 * @property {any} [footer]
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	let header = prop($$props, 'header', 3, Header),
		footer = prop($$props, 'footer', 3, null);

	// We need a disassociated copy of the initial settings to work with.
	settings.set({ ...$config().settings });

	// We might have some initial notifications to display too.
	if ($config().notifications.length) {
		for (const notification of $config().notifications) {
			notifications.add(notification);
		}
	}

	onMount(() => {
		// Periodically check the state.
		appState.startPeriodicFetch();

		// Be a good citizen and clean up the timer when exiting our settings.
		return () => appState.stopPeriodicFetch();
	});

	var $$exports = { ...legacy_api() };
	var fragment = root$8();
	var node = first_child(fragment);

	{
		var consequent = ($$anchor) => {
			const HeaderComponent = tag(user_derived(header), 'HeaderComponent');

			get$1(HeaderComponent);

			var fragment_1 = comment();
			var node_1 = first_child(fragment_1);

			add_svelte_meta(
				() => component(node_1, () => get$1(HeaderComponent), ($$anchor, HeaderComponent_1) => {
					HeaderComponent_1($$anchor, {});
				}),
				'component',
				Settings,
				37,
				1,
				{ componentTag: 'HeaderComponent' }
			);

			append($$anchor, fragment_1);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (header()) $$render(consequent);
			}),
			'if',
			Settings,
			35,
			0
		);
	}

	var node_2 = sibling(node, 2);

	{
		var consequent_1 = ($$anchor) => {
			var fragment_2 = comment();
			var node_3 = first_child(fragment_2);

			add_svelte_meta(() => snippet(node_3, () => $$props.children), 'render', Settings, 40, 1, { snippetName: 'children' });
			append($$anchor, fragment_2);
		};

		var alternate = ($$anchor) => {};

		add_svelte_meta(
			() => if_block(node_2, ($$render) => {
				if ($$props.children) $$render(consequent_1); else $$render(alternate, -1);
			}),
			'if',
			Settings,
			39,
			0
		);
	}

	var node_4 = sibling(node_2, 2);

	{
		var consequent_2 = ($$anchor) => {
			const FooterComponent = tag(user_derived(footer), 'FooterComponent');

			get$1(FooterComponent);

			var fragment_3 = comment();
			var node_5 = first_child(fragment_3);

			add_svelte_meta(
				() => component(node_5, () => get$1(FooterComponent), ($$anchor, FooterComponent_1) => {
					FooterComponent_1($$anchor, {});
				}),
				'component',
				Settings,
				46,
				1,
				{ componentTag: 'FooterComponent' }
			);

			append($$anchor, fragment_3);
		};

		add_svelte_meta(
			() => if_block(node_4, ($$render) => {
				if (footer()) $$render(consequent_2);
			}),
			'if',
			Settings,
			44,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Header_1[FILENAME] = 'ui/lite/Header.svelte';

var root$7 = add_locations(from_html(`<a class="button btn-lg btn-primary"> </a>`), Header_1[FILENAME], [[7, 1]]);

function Header_1($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, Header_1);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	var $$exports = { ...legacy_api() };

	init();

	add_svelte_meta(
		() => Header($$anchor, {
			children: wrap_snippet(Header_1, ($$anchor, $$slotProps) => {
				var a = root$7();
				var text = only_child(a, true);

				template_effect(() => {
					set_attribute(a, 'href', $urls().header_discount);
					set_text(text, $strings().get_licence_discount_text);
				});

				root$7.hydrate_assign_locations(a);
				append($$anchor, a);
			}),
			$$slots: { default: true }
		}),
		'component',
		Header_1,
		6,
		0,
		{ componentTag: 'Header' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

NavItem[FILENAME] = 'ui/components/NavItem.svelte';

var root$6 = add_locations(from_html(`<li><a> </a></li>`), NavItem[FILENAME], [[11, 0, [[12, 1]]]]);

function NavItem($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, NavItem);

	let focus = tag(state(false), 'focus');
	let hover = tag(state(false), 'hover');
	var $$exports = { ...legacy_api() };
	var li = root$6();
	let classes;
	var a = child(li);
	var text = only_child(a, true);

	action(a, ($$node) => link?.($$node));
	action(li, ($$node, $$action_arg) => active?.($$node, $$action_arg), () => $$props.tab.routeMatcher ? $$props.tab.routeMatcher : $$props.tab.route);

	template_effect(
		($0, $1) => {
			classes = set_class(li, 1, 'nav-item', null, classes, { focus: get$1(focus), hover: get$1(hover) });
			set_attribute(a, 'href', $$props.tab.route);
			set_attribute(a, 'title', $0);
			set_text(text, $1);
		},
		[() => $$props.tab.title(), () => $$props.tab.title()]
	);

	delegated('focusin', a, function focusin() {
		return set(focus, true);
	});

	delegated('focusout', a, function focusout() {
		return set(focus, false);
	});

	event('mouseenter', a, function mouseenter() {
		return set(hover, true);
	});

	event('mouseleave', a, function mouseleave() {
		return set(hover, false);
	});

	root$6.hydrate_assign_locations(li);
	append($$anchor, li);

	return pop($$exports);
}

delegate(['focusin', 'focusout']);

/**
 * Get the user's current locale string.
 *
 * @return {string}
 */
function getLocale() {
	return (navigator.languages && navigator.languages.length) ? navigator.languages[ 0 ] : navigator.language;
}

/**
 * Get number formatted for user's current locale.
 *
 * @param {number} num
 *
 * @return {string}
 */
function numToString( num ) {
	return Intl.NumberFormat( getLocale() ).format( num );
}

/*
Adapted from https://github.com/mattdesl
Distributed under MIT License https://github.com/mattdesl/eases/blob/master/LICENSE.md
*/

/**
 * Returns value as is.
 *
 * @param {number} t
 * @returns {number}
 */
function linear(t) {
	return t;
}

/**
 * Cubic scaling, decelerate towards end.
 *
 * @param {number} t
 * @returns {number}
 */
function cubicOut(t) {
	const f = t - 1.0;
	return f * f * f + 1.0;
}

/**
 * @param {any} obj
 * @returns {obj is Date}
 */
function is_date(obj) {
	return Object.prototype.toString.call(obj) === '[object Date]';
}

/** @import { Task } from '../internal/client/types' */
/** @import { Tweened, TweenOptions } from './public' */

/**
 * @template T
 * @param {T} a
 * @param {T} b
 * @returns {(t: number) => T}
 */
function get_interpolator(a, b) {
	if (a === b || a !== a) return () => a;

	const type = typeof a;
	if (type !== typeof b || Array.isArray(a) !== Array.isArray(b)) {
		throw new Error('Cannot interpolate values of different type');
	}

	if (Array.isArray(a)) {
		const arr = /** @type {Array<any>} */ (b).map((bi, i) => {
			return get_interpolator(/** @type {Array<any>} */ (a)[i], bi);
		});

		// @ts-ignore
		return (t) => arr.map((fn) => fn(t));
	}

	if (type === 'object') {
		if (!a || !b) {
			throw new Error('Object cannot be null');
		}

		if (is_date(a) && is_date(b)) {
			const an = a.getTime();
			const bn = b.getTime();
			const delta = bn - an;

			// @ts-ignore
			return (t) => new Date(an + t * delta);
		}

		const keys = Object.keys(b);

		/** @type {Record<string, (t: number) => T>} */
		const interpolators = {};
		keys.forEach((key) => {
			// @ts-ignore
			interpolators[key] = get_interpolator(a[key], b[key]);
		});

		// @ts-ignore
		return (t) => {
			/** @type {Record<string, any>} */
			const result = {};
			keys.forEach((key) => {
				result[key] = interpolators[key](t);
			});
			return result;
		};
	}

	if (type === 'number') {
		const delta = /** @type {number} */ (b) - /** @type {number} */ (a);
		// @ts-ignore
		return (t) => a + t * delta;
	}

	// for non-numeric values, snap to the final value immediately
	return () => b;
}

/**
 * A wrapper for a value that tweens smoothly to its target value. Changes to `tween.target` will cause `tween.current` to
 * move towards it over time, taking account of the `delay`, `duration` and `easing` options.
 *
 * ```svelte
 * <script>
 * 	import { Tween } from 'svelte/motion';
 *
 * 	const tween = new Tween(0);
 * </script>
 *
 * <input type="range" bind:value={tween.target} />
 * <input type="range" value={tween.current} disabled />
 * ```
 * @template T
 * @since 5.8.0
 */
class Tween {
	#current;
	#target;

	/** @type {TweenOptions<T>} */
	#defaults;

	/** @type {import('../internal/client/types').Task | null} */
	#task = null;

	/**
	 * @param {T} value
	 * @param {TweenOptions<T>} options
	 */
	constructor(value, options = {}) {
		this.#current = state(value);
		this.#target = state(value);
		this.#defaults = options;

		if (DEV) {
			tag(this.#current, 'Tween.current');
			tag(this.#target, 'Tween.target');
		}
	}

	/**
	 * Create a tween whose value is bound to the return value of `fn`. This must be called
	 * inside an effect root (for example, during component initialisation).
	 *
	 * ```svelte
	 * <script>
	 * 	import { Tween } from 'svelte/motion';
	 *
	 * 	let { number } = $props();
	 *
	 * 	const tween = Tween.of(() => number);
	 * </script>
	 * ```
	 * @template U
	 * @param {() => U} fn
	 * @param {TweenOptions<U>} [options]
	 */
	static of(fn, options) {
		const tween = new Tween(fn(), options);

		render_effect(() => {
			tween.set(fn());
		});

		return tween;
	}

	/**
	 * Sets `tween.target` to `value` and returns a `Promise` that resolves if and when `tween.current` catches up to it.
	 *
	 * If `options` are provided, they will override the tween's defaults.
	 * @param {T} value
	 * @param {TweenOptions<T>} [options]
	 * @returns
	 */
	set(value, options) {
		set(this.#target, value);

		let {
			delay = 0,
			duration = 400,
			easing = linear,
			interpolate = get_interpolator
		} = { ...this.#defaults, ...options };

		if (duration === 0) {
			this.#task?.abort();
			set(this.#current, value);
			return Promise.resolve();
		}

		const start = raf.now() + delay;

		/** @type {(t: number) => T} */
		let fn;
		let started = false;
		let previous_task = this.#task;

		this.#task = loop((now) => {
			if (now < start) {
				return true;
			}

			if (!started) {
				started = true;

				const prev = this.#current.v;

				fn = interpolate(prev, value);

				if (typeof duration === 'function') {
					duration = duration(prev, value);
				}

				previous_task?.abort();
				previous_task = null;
			}

			const elapsed = now - start;

			if (elapsed > /** @type {number} */ (duration)) {
				set(this.#current, value);
				return false;
			}

			set(this.#current, fn(easing(elapsed / /** @type {number} */ (duration))));
			return true;
		});

		return this.#task.promise;
	}

	get current() {
		return get$1(this.#current);
	}

	get target() {
		return get$1(this.#target);
	}

	set target(v) {
		this.set(v);
	}
}

ProgressBar[FILENAME] = 'ui/components/ProgressBar.svelte';

var root$5 = add_locations(from_html(`<div><span></span></div>`), ProgressBar[FILENAME], [[62, 0, [[71, 1]]]]);

function ProgressBar($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, ProgressBar);

	/**
	 * @typedef {Object} Props
	 * @property {number} [percentComplete]
	 * @property {boolean} [starting]
	 * @property {boolean} [running]
	 * @property {boolean} [paused]
	 * @property {string} [title]
	 * @property {function} [onclick]
	 * @property {function} [onmouseenter]
	 * @property {function} [onmouseleave]
	 */
	/** @type {Props} */
	let percentComplete = prop($$props, 'percentComplete', 3, 0),
		starting = prop($$props, 'starting', 3, false),
		running = prop($$props, 'running', 3, false),
		paused = prop($$props, 'paused', 3, false),
		title = prop($$props, 'title', 3, "");

	const progressTween = new Tween(0, { duration: 400, easing: cubicOut });

	/**
	 * Utility function for reactively getting the progress.
	 *
	 * @param {number} percent
	 *
	 * @return {number|*}
	 */
	function getProgress(percent) {
		if (percent < 1) {
			return 0;
		}

		if (percent >= 100) {
			return 100;
		}

		return percent;
	}

	user_effect(() => {
		progressTween.set(getProgress(percentComplete()));
	});

	let complete = tag(user_derived(() => percentComplete() >= 100), 'complete');
	var $$exports = { ...legacy_api() };
	var div = root$5();
	let classes;
	var span = child(div);
	let classes_1;

	template_effect(() => {
		classes = set_class(div, 1, 'progress-bar', null, classes, { stripe: running() && !paused(), animate: starting() });
		set_attribute(div, 'title', title());
		classes_1 = set_class(span, 1, 'indicator animate', null, classes_1, { complete: get$1(complete), running: running() });
		set_style(span, `width: ${progressTween.current ?? ''}%`);
	});

	delegated('click', div, function (...$$args) {
		apply(() => $$props.onclick, this, $$args, ProgressBar, [67, 2]);
	});

	event('mouseenter', div, function (...$$args) {
		apply(() => $$props.onmouseenter, this, $$args, ProgressBar, [68, 2]);
	});

	event('mouseleave', div, function (...$$args) {
		apply(() => $$props.onmouseleave, this, $$args, ProgressBar, [69, 2]);
	});

	root$5.hydrate_assign_locations(div);
	append($$anchor, div);

	return pop($$exports);
}

delegate(['click']);

OffloadStatusFlyout[FILENAME] = 'ui/components/OffloadStatusFlyout.svelte';

var root$4 = add_locations(from_html(`<td class="numeric"><a> </a></td>`), OffloadStatusFlyout[FILENAME], [[172, 7, [[173, 8]]]]);
var root_1$1 = add_locations(from_html(`<td class="numeric"> </td>`), OffloadStatusFlyout[FILENAME], [[176, 7]]);
var root_2 = add_locations(from_html(`<td class="numeric"><a> </a></td>`), OffloadStatusFlyout[FILENAME], [[179, 7, [[180, 8]]]]);
var root_3 = add_locations(from_html(`<td class="numeric"> </td>`), OffloadStatusFlyout[FILENAME], [[183, 7]]);
var root_4 = add_locations(from_html(`<tr><td> </td><!><!></tr>`), OffloadStatusFlyout[FILENAME], [[169, 5, [[170, 6]]]]);
var root_5 = add_locations(from_html(`<tfoot><tr><td> </td><td class="numeric"> </td><td class="numeric"> </td></tr></tfoot>`), OffloadStatusFlyout[FILENAME], [[190, 5, [[191, 5, [[192, 6], [193, 6], [194, 6]]]]]]);

var root_6 = add_locations(from_html(`<table><thead><tr><th> </th><th class="numeric"> </th><th class="numeric"> </th></tr></thead><tbody></tbody><!></table>`), OffloadStatusFlyout[FILENAME], [
	[
		158,
		3,
		[
			[159, 4, [[160, 4, [[161, 5], [162, 5], [163, 5]]]]],
			[167, 4]
		]
	]
]);

var root_7 = add_locations(from_html(`<p></p>`), OffloadStatusFlyout[FILENAME], [[206, 5]]);
var root_8 = add_locations(from_html(`<!> <a class="button btn-sm btn-primary licence" target="_blank"><img alt="stars icon" style="margin-right: 5px;"/> </a>`, 1), OffloadStatusFlyout[FILENAME], [[208, 4, [[209, 5]]]]);
var root_9 = from_html(`<!> <!>`, 1);
var root_10 = from_html(`<!> <!>`, 1);

function OffloadStatusFlyout($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, OffloadStatusFlyout);

	var $$ownership_validator = create_ownership_validator($$props);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $summaryCounts = () => (
		validate_store(summaryCounts, 'summaryCounts'),
		store_get(summaryCounts, '$summaryCounts', $$stores)
	);

	const $counts = () => (
		validate_store(counts, 'counts'),
		store_get(counts, '$counts', $$stores)
	);

	const $offloadRemainingUpsell = () => (
		validate_store(offloadRemainingUpsell, 'offloadRemainingUpsell'),
		store_get(offloadRemainingUpsell, '$offloadRemainingUpsell', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [expanded]
	 * @property {any} [buttonRef]
	 * @property {any} [panelRef]
	 * @property {boolean} [hasFocus]
	 * @property {boolean} [refreshing]
	 * @property {import("svelte").Snippet} [footer]
	 */
	/** @type {Props} */
	let expanded = prop($$props, 'expanded', 15, false),
		buttonRef = prop($$props, 'buttonRef', 31, () => tag_proxy(proxy({}), 'buttonRef')),
		panelRef = prop($$props, 'panelRef', 31, () => tag_proxy(proxy({}), 'panelRef')),
		hasFocus = prop($$props, 'hasFocus', 15, false),
		refreshing = prop($$props, 'refreshing', 15, false);

	/**
	 * Keep track of when a child control gets mouse focus.
	 */
	function handleMouseEnter() {
		hasFocus(true);
	}

	/**
	 * Keep track of when a child control loses mouse focus.
	 */
	function handleMouseLeave() {
		hasFocus(false);
	}

	/**
	 * When the panel is clicked, select the first focusable element
	 * so that clicking outside the panel triggers a lost focus event.
	 *
	 * @property {Event} [event]
	 */
	function handlePanelClick(event) {
		if (event.target.closest("a")) {
			return;
		}

		event.preventDefault();
		hasFocus(true);

		const firstFocusable = panelRef().querySelector("a:not([tabindex='-1']),button:not([tabindex='-1'])");

		if (firstFocusable) {
			firstFocusable.focus();
		}
	}

	/**
	 * When either the button or panel completely lose focus, close the flyout.
	 *
	 * @param {FocusEvent} event
	 *
	 * @return {boolean}
	 */
	function handleFocusOut(event) {
		if (!expanded()) {
			return false;
		}

		// Mouse click and OffloadStatus control/children no longer have mouse focus.
		if (strict_equals(event.relatedTarget, null) && !hasFocus()) {
			expanded(false);
		}

		// Keyboard focus change and new focused control isn't within OffloadStatus/Flyout.
		if (strict_equals(event.relatedTarget, null, false) && strict_equals(event.relatedTarget, buttonRef(), false) && !panelRef().contains(event.relatedTarget)) {
			expanded(false);
		}
	}

	/**
	 * Handle cancel event from panel and button.
	 */
	function handleCancel() {
		buttonRef().focus();
		expanded(false);
	}

	/**
	 * Manually refresh the media counts.
	 *
	 * @return {Promise<void>}
	 */
	async function handleRefresh() {
		let start = Date.now();

		refreshing(true);

		let params = { refreshMediaCounts: true };
		let json = (await track_reactivity_loss(api.get("state", params)))();

		(await track_reactivity_loss(delayMin(start, 1000)))();
		appState.updateState(json);
		refreshing(false);
		buttonRef().focus();
	}

	var $$exports = { ...legacy_api() };
	var fragment = root_10();
	var node = first_child(fragment);

	{
		let $0 = user_derived(() => expanded() ? $strings().hide_details : $strings().show_details);

		$$ownership_validator.binding('buttonRef', Button, buttonRef);

		add_svelte_meta(
			() => Button(node, {
				expandable: true,
				get expanded() {
					return expanded();
				},
				onclick: () => expanded(!expanded()),
				get title() {
					return get$1($0);
				},
				onfocusout: handleFocusOut,
				onCancel: handleCancel,
				get ref() {
					return buttonRef();
				},

				set ref($$value) {
					buttonRef($$value);
				}
			}),
			'component',
			OffloadStatusFlyout,
			130,
			0,
			{ componentTag: 'Button' }
		);
	}

	var node_1 = sibling(node, 2);

	{
		var consequent_5 = ($$anchor) => {
			{
				$$ownership_validator.binding('panelRef', Panel, panelRef);

				add_svelte_meta(
					() => Panel($$anchor, {
						multi: true,
						flyout: true,
						refresh: true,
						get refreshing() {
							return refreshing();
						},

						get heading() {
							return $strings().offload_status_title;
						},

						get refreshDesc() {
							return $strings().refresh_media_counts_desc;
						},
						onfocusout: handleFocusOut,
						onmouseenter: handleMouseEnter,
						onmouseleave: handleMouseLeave,
						onmousedown: handleMouseEnter,
						onclick: handlePanelClick,
						onCancel: handleCancel,
						onRefresh: handleRefresh,
						get ref() {
							return panelRef();
						},

						set ref($$value) {
							panelRef($$value);
						},

						children: wrap_snippet(OffloadStatusFlyout, ($$anchor, $$slotProps) => {
							var fragment_2 = root_9();
							var node_2 = first_child(fragment_2);

							add_svelte_meta(
								() => PanelRow(node_2, {
									class: 'summary',
									children: wrap_snippet(OffloadStatusFlyout, ($$anchor, $$slotProps) => {
										var table = root_6();
										var thead = child(table);
										var tr = child(thead);
										var th = child(tr);
										var text = only_child(th, true);
										var th_1 = sibling(th);
										var text_1 = only_child(th_1, true);
										var th_2 = sibling(th_1);
										var text_2 = only_child(th_2, true);

										reset(tr);
										reset(thead);

										var tbody = sibling(thead);

										add_svelte_meta(
											() => each(tbody, 5, $summaryCounts, (summary) => summary.type, ($$anchor, summary) => {
												var tr_1 = root_4();
												var td = child(tr_1);
												var text_3 = only_child(td, true);
												var node_3 = sibling(td);

												{
													var consequent = ($$anchor) => {
														var td_1 = root$4();
														var a = child(td_1);
														var text_4 = only_child(a, true);

														reset(td_1);

														template_effect(
															($0) => {
																set_attribute(a, 'href', get$1(summary).offloaded_url);
																set_text(text_4, $0);
															},
															[() => numToString(get$1(summary).offloaded)]
														);

														root$4.hydrate_assign_locations(td_1);
														append($$anchor, td_1);
													};

													var alternate = ($$anchor) => {
														var td_2 = root_1$1();
														var text_5 = only_child(td_2, true);

														template_effect(($0) => set_text(text_5, $0), [() => numToString(get$1(summary).offloaded)]);
														root_1$1.hydrate_assign_locations(td_2);
														append($$anchor, td_2);
													};

													add_svelte_meta(
														() => if_block(node_3, ($$render) => {
															if (get$1(summary).offloaded_url) $$render(consequent); else $$render(alternate, -1);
														}),
														'if',
														OffloadStatusFlyout,
														171,
														6
													);
												}

												var node_4 = sibling(node_3);

												{
													var consequent_1 = ($$anchor) => {
														var td_3 = root_2();
														var a_1 = child(td_3);
														var text_6 = only_child(a_1, true);

														reset(td_3);

														template_effect(
															($0) => {
																set_attribute(a_1, 'href', get$1(summary).not_offloaded_url);
																set_text(text_6, $0);
															},
															[() => numToString(get$1(summary).not_offloaded)]
														);

														root_2.hydrate_assign_locations(td_3);
														append($$anchor, td_3);
													};

													var alternate_1 = ($$anchor) => {
														var td_4 = root_3();
														var text_7 = only_child(td_4, true);

														template_effect(($0) => set_text(text_7, $0), [() => numToString(get$1(summary).not_offloaded)]);
														root_3.hydrate_assign_locations(td_4);
														append($$anchor, td_4);
													};

													add_svelte_meta(
														() => if_block(node_4, ($$render) => {
															if (get$1(summary).not_offloaded_url) $$render(consequent_1); else $$render(alternate_1, -1);
														}),
														'if',
														OffloadStatusFlyout,
														178,
														6
													);
												}

												reset(tr_1);
												template_effect(() => set_text(text_3, get$1(summary).name));
												root_4.hydrate_assign_locations(tr_1);
												append($$anchor, tr_1);
											}),
											'each',
											OffloadStatusFlyout,
											168,
											4
										);

										reset(tbody);

										var node_5 = sibling(tbody);

										{
											var consequent_2 = ($$anchor) => {
												var tfoot = root_5();
												var tr_2 = child(tfoot);
												var td_5 = child(tr_2);
												var text_8 = only_child(td_5, true);
												var td_6 = sibling(td_5);
												var text_9 = only_child(td_6, true);
												var td_7 = sibling(td_6);
												var text_10 = only_child(td_7, true);

												reset(tr_2);
												reset(tfoot);

												template_effect(
													($0, $1) => {
														set_text(text_8, $strings().summary_total_row_title);
														set_text(text_9, $0);
														set_text(text_10, $1);
													},
													[
														() => numToString($counts().offloaded),
														() => numToString($counts().not_offloaded)
													]
												);

												root_5.hydrate_assign_locations(tfoot);
												append($$anchor, tfoot);
											};

											add_svelte_meta(
												() => if_block(node_5, ($$render) => {
													if ($summaryCounts().length > 1) $$render(consequent_2);
												}),
												'if',
												OffloadStatusFlyout,
												189,
												4
											);
										}

										reset(table);

										template_effect(() => {
											set_text(text, $strings().summary_type_title);
											set_text(text_1, $strings().summary_offloaded_title);
											set_text(text_2, $strings().summary_not_offloaded_title);
										});

										root_6.hydrate_assign_locations(table);
										append($$anchor, table);
									}),
									$$slots: { default: true }
								}),
								'component',
								OffloadStatusFlyout,
								157,
								2,
								{ componentTag: 'PanelRow' }
							);

							var node_6 = sibling(node_2, 2);

							{
								var consequent_3 = ($$anchor) => {
									var fragment_3 = comment();
									var node_7 = first_child(fragment_3);

									add_svelte_meta(() => snippet(node_7, () => $$props.footer), 'render', OffloadStatusFlyout, 202, 3, { snippetName: 'footer' });
									append($$anchor, fragment_3);
								};

								var alternate_2 = ($$anchor) => {
									add_svelte_meta(
										() => PanelRow($$anchor, {
											footer: true,
											class: 'upsell',
											children: wrap_snippet(OffloadStatusFlyout, ($$anchor, $$slotProps) => {
												var fragment_5 = root_8();
												var node_8 = first_child(fragment_5);

												{
													var consequent_4 = ($$anchor) => {
														var p = root_7();

														html(p, $offloadRemainingUpsell, true, void 0, void 0, void 0, [OffloadStatusFlyout[FILENAME], 206, 8]);
														reset(p);
														root_7.hydrate_assign_locations(p);
														append($$anchor, p);
													};

													add_svelte_meta(
														() => if_block(node_8, ($$render) => {
															if ($offloadRemainingUpsell()) $$render(consequent_4);
														}),
														'if',
														OffloadStatusFlyout,
														205,
														4
													);
												}

												var a_2 = sibling(node_8, 2);
												var img = child(a_2);
												var text_11 = sibling(img);

												reset(a_2);

												template_effect(() => {
													set_attribute(a_2, 'href', $urls().upsell_discount);
													set_attribute(img, 'src', $urls().assets + "img/icon/stars.svg");
													set_text(text_11, ` ${$strings().offload_remaining_upsell_cta ?? ''}`);
												});

												root_8.hydrate_assign_locations(fragment_5);
												append($$anchor, fragment_5);
											}),
											$$slots: { default: true }
										}),
										'component',
										OffloadStatusFlyout,
										204,
										3,
										{ componentTag: 'PanelRow' }
									);
								};

								add_svelte_meta(
									() => if_block(node_6, ($$render) => {
										if ($$props.footer) $$render(consequent_3); else $$render(alternate_2, -1);
									}),
									'if',
									OffloadStatusFlyout,
									201,
									2
								);
							}

							append($$anchor, fragment_2);
						}),
						$$slots: { default: true }
					}),
					'component',
					OffloadStatusFlyout,
					141,
					1,
					{ componentTag: 'Panel' }
				);
			}
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if (expanded()) $$render(consequent_5);
			}),
			'if',
			OffloadStatusFlyout,
			140,
			0
		);
	}

	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

OffloadStatus[FILENAME] = 'ui/components/OffloadStatus.svelte';

var root$3 = add_locations(from_html(`<img class="icon type"/>`), OffloadStatus[FILENAME], [[103, 3]]);
var root_1 = add_locations(from_html(`<div><div class="nav-status"><!> <p class="status-text"><strong> </strong> <span></span></p> <!></div> <!></div>`), OffloadStatus[FILENAME], [[92, 0, [[95, 1, [[110, 2, [[114, 3], [115, 3]]]]]]]]);

function OffloadStatus($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, OffloadStatus);

	var $$ownership_validator = create_ownership_validator($$props);

	const $counts = () => (
		validate_store(counts, 'counts'),
		store_get(counts, '$counts', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {boolean} [expanded] - Controls whether flyout is visible or not.
	 * @property {any} [flyoutButton]
	 * @property {boolean} [hasFocus]
	 * @property {import("svelte").Snippet} [flyout]
	 */
	/** @type {Props} */
	let expanded = prop($$props, 'expanded', 15, false),
		flyoutButton = prop($$props, 'flyoutButton', 31, () => tag_proxy(proxy({}), 'flyoutButton')),
		hasFocus = prop($$props, 'hasFocus', 15, false);

	/**
	 * Returns the numeric percentage progress for total offloaded media.
	 *
	 * @param {number} total
	 * @param {number} offloaded
	 *
	 * @return {number}
	 */
	function getPercentComplete(total, offloaded) {
		if (total < 1 || offloaded < 1) {
			return 0;
		}

		const percent = Math.floor(Math.abs(offloaded / total * 100));

		if (percent > 100) {
			return 100;
		}

		return percent;
	}

	let percentComplete = tag(user_derived(() => getPercentComplete($counts().total, $counts().offloaded)), 'percentComplete');
	let complete = tag(user_derived(() => get$1(percentComplete) >= 100), 'complete');

	/**
	 * Returns a formatted title string reflecting the current status.
	 *
	 * @param {number} percent
	 * @param {number} total
	 * @param {number} offloaded
	 * @param {string} description
	 *
	 * @return {string}
	 */
	function getTitle(percent, total, offloaded, description) {
		return percent + "% (" + numToString(offloaded) + "/" + numToString(total) + ") " + description;
	}

	let title = tag(user_derived(() => getTitle(get$1(percentComplete), $counts().total, $counts().offloaded, $strings().offloaded)), 'title');

	/**
	 * Handles a click to toggle the flyout.
	 */
	function handleClick() {
		expanded(!expanded());
		flyoutButton().focus();

		// We've handled the click.
		return true;
	}

	/**
	 * Keep track of when a child control gets mouse focus.
	 */
	function handleMouseEnter() {
		hasFocus(true);
	}

	/**
	 * Keep track of when a child control loses mouse focus.
	 */
	function handleMouseLeave() {
		hasFocus(false);
	}

	var $$exports = { ...legacy_api() };
	var div = root_1();
	let classes;
	var div_1 = child(div);
	var node = child(div_1);

	{
		var consequent = ($$anchor) => {
			var img = root$3();

			template_effect(() => {
				set_attribute(img, 'src', $urls().assets + "img/icon/licence-checked.svg");
				set_attribute(img, 'alt', get$1(title));
				set_attribute(img, 'title', get$1(title));
			});

			root$3.hydrate_assign_locations(img);
			append($$anchor, img);
		};

		add_svelte_meta(
			() => if_block(node, ($$render) => {
				if (get$1(complete)) $$render(consequent);
			}),
			'if',
			OffloadStatus,
			102,
			2
		);
	}

	var p = sibling(node, 2);
	var strong = child(p);
	var text = only_child(strong);
	var span = sibling(strong, 2);

	html(span, () => $strings().offloaded, true, void 0, void 0, void 0, [OffloadStatus[FILENAME], 115, 10]);

	var node_1 = sibling(p, 2);

	add_svelte_meta(
		() => ProgressBar(node_1, {
			get percentComplete() {
				return get$1(percentComplete);
			},

			get title() {
				return get$1(title);
			}
		}),
		'component',
		OffloadStatus,
		117,
		2,
		{ componentTag: 'ProgressBar' }
	);

	var node_2 = sibling(div_1, 2);

	{
		var consequent_1 = ($$anchor) => {
			var fragment = comment();
			var node_3 = first_child(fragment);

			add_svelte_meta(() => snippet(node_3, () => $$props.flyout), 'render', OffloadStatus, 123, 2, { snippetName: 'flyout' });
			append($$anchor, fragment);
		};

		var alternate = ($$anchor) => {
			{
				$$ownership_validator.binding('expanded', OffloadStatusFlyout, expanded);
				$$ownership_validator.binding('hasFocus', OffloadStatusFlyout, hasFocus);
				$$ownership_validator.binding('flyoutButton', OffloadStatusFlyout, flyoutButton);

				add_svelte_meta(
					() => OffloadStatusFlyout($$anchor, {
						get expanded() {
							return expanded();
						},

						set expanded($$value) {
							expanded($$value);
						},

						get hasFocus() {
							return hasFocus();
						},

						set hasFocus($$value) {
							hasFocus($$value);
						},

						get buttonRef() {
							return flyoutButton();
						},

						set buttonRef($$value) {
							flyoutButton($$value);
						}
					}),
					'component',
					OffloadStatus,
					125,
					2,
					{ componentTag: 'OffloadStatusFlyout' }
				);
			}
		};

		add_svelte_meta(
			() => if_block(node_2, ($$render) => {
				if ($$props.flyout) $$render(consequent_1); else $$render(alternate, -1);
			}),
			'if',
			OffloadStatus,
			122,
			1
		);
	}

	template_effect(() => {
		classes = set_class(div, 1, 'nav-status-wrapper svelte-c4vmjd', null, classes, { complete: get$1(complete) });
		set_attribute(div_1, 'title', get$1(title));
		set_attribute(p, 'title', get$1(title));
		set_text(text, `${get$1(percentComplete) ?? ''}%`);
	});

	delegated('click', div_1, handleClick);
	event('mouseenter', div_1, handleMouseEnter);
	event('mouseleave', div_1, handleMouseLeave);
	root_1.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

delegate(['click']);

Nav[FILENAME] = 'ui/components/Nav.svelte';

var root$2 = add_locations(from_html(`<div class="nav"><div class="items"><ul class="nav"></ul> <!></div></div>`), Nav[FILENAME], [[14, 0, [[15, 1, [[16, 2]]]]]]);

function Nav($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Nav);

	const $pages = () => (
		validate_store(pages, 'pages'),
		store_get(pages, '$pages', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	var $$exports = { ...legacy_api() };

	var /**
	 * @typedef {Object} Props
	 * @property {import("svelte").Snippet} [children]
	 */
	/** @type {Props} */
	div = root$2();

	var div_1 = child(div);
	var ul = child(div_1);

	add_svelte_meta(
		() => each(ul, 5, $pages, (tab) => tab.position, ($$anchor, tab) => {
			var fragment = comment();
			var node = first_child(fragment);

			{
				var consequent = ($$anchor) => {
					add_svelte_meta(
						() => NavItem($$anchor, {
							get tab() {
								return get$1(tab);
							}
						}),
						'component',
						Nav,
						19,
						5,
						{ componentTag: 'NavItem' }
					);
				};

				add_svelte_meta(
					() => if_block(node, ($$render) => {
						if (get$1(tab).nav && get$1(tab).title) $$render(consequent);
					}),
					'if',
					Nav,
					18,
					4
				);
			}

			append($$anchor, fragment);
		}),
		'each',
		Nav,
		17,
		3
	);

	var node_1 = sibling(ul, 2);

	{
		var consequent_1 = ($$anchor) => {
			var fragment_2 = comment();
			var node_2 = first_child(fragment_2);

			add_svelte_meta(() => snippet(node_2, () => $$props.children), 'render', Nav, 24, 3, { snippetName: 'children' });
			append($$anchor, fragment_2);
		};

		var alternate = ($$anchor) => {
			add_svelte_meta(() => OffloadStatus($$anchor, {}), 'component', Nav, 26, 3, { componentTag: 'OffloadStatus' });
		};

		add_svelte_meta(
			() => if_block(node_1, ($$render) => {
				if ($$props.children) $$render(consequent_1); else $$render(alternate, -1);
			}),
			'if',
			Nav,
			23,
			2
		);
	}
	root$2.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Pages[FILENAME] = 'ui/components/Pages.svelte';

var root$1 = add_locations(from_html(`<!> <div><!> <!></div>`, 1), Pages[FILENAME], [[21, 0]]);

function Pages($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Pages);

	const $routes = () => (
		validate_store(routes, 'routes'),
		store_get(routes, '$routes', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();

	/**
	 * @typedef {Object} Props
	 * @property {any} [nav] - These components can be overridden.
	 * @property {import("svelte").Snippet} [children]
	 * @property {string} [class]
	 */
	/** @type {Props} */
	let nav = prop($$props, 'nav', 3, Nav),
		classes = prop($$props, 'class', 3, "");

	const NavComponent = tag(user_derived(nav), 'NavComponent');
	var $$exports = { ...legacy_api() };
	var fragment = root$1();
	var node = first_child(fragment);

	add_svelte_meta(
		() => component(node, () => get$1(NavComponent), ($$anchor, NavComponent_1) => {
			NavComponent_1($$anchor, {});
		}),
		'component',
		Pages,
		19,
		0,
		{ componentTag: 'NavComponent' }
	);

	var div = sibling(node, 2);
	var node_1 = child(div);

	add_svelte_meta(
		() => Router(node_1, {
			get routes() {
				return $routes();
			}
		}),
		'component',
		Pages,
		22,
		1,
		{ componentTag: 'Router' }
	);

	var node_2 = sibling(node_1, 2);

	{
		var consequent = ($$anchor) => {
			var fragment_1 = comment();
			var node_3 = first_child(fragment_1);

			add_svelte_meta(() => snippet(node_3, () => $$props.children), 'render', Pages, 24, 2, { snippetName: 'children' });
			append($$anchor, fragment_1);
		};

		var alternate = ($$anchor) => {};

		add_svelte_meta(
			() => if_block(node_2, ($$render) => {
				if ($$props.children) $$render(consequent); else $$render(alternate, -1);
			}),
			'if',
			Pages,
			23,
			1
		);
	}
	template_effect(() => set_class(div, 1, `wpome-wrapper ${classes() ?? ''}`));
	root$1.hydrate_assign_locations(fragment);
	append($$anchor, fragment);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Sidebar[FILENAME] = 'ui/lite/Sidebar.svelte';

var root = add_locations(from_html(`<div class="as3cf-sidebar lite"><a class="as3cf-banner"></a> <div class="as3cf-upgrade-details"><h1>Upgrade</h1> <h2>Gain access to more features when you upgrade to WP Offload Media</h2> <ul><li>Email support</li> <li>Offload existing media items</li> <li>Manage offloaded files in WordPress</li> <li>Serve assets like JS, CSS, and fonts from CloudFront or another CDN</li> <li>Deliver private media via CloudFront</li> <li>Offload media from popular plugins like WooCommerce, Easy Digital Downloads, BuddyBoss, and more</li></ul></div> <div class="subscribe"><h2>Get up to 40% off your first year of WP Offload Media!</h2> <a class="button btn-lg btn-primary">Get the discount</a> <p class="discount-applied">* Discount applied automatically.</p></div></div>`), Sidebar[FILENAME], [
	[
		5,
		0,
		[
			[6, 1],
			[
				8,
				1,
				[
					[9, 2],
					[10, 2],
					[
						11,
						2,
						[[12, 3], [13, 3], [14, 3], [15, 3], [16, 3], [17, 3]]
					]
				]
			],
			[20, 1, [[21, 2], [22, 2], [23, 2]]]
		]
	]
]);

function Sidebar($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, false, Sidebar);

	const $urls = () => (
		validate_store(urls, 'urls'),
		store_get(urls, '$urls', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	var $$exports = { ...legacy_api() };

	init();

	var div = root();
	var a = child(div);
	var div_1 = sibling(a, 4);
	var a_1 = sibling(child(div_1), 2);

	template_effect(() => {
		set_attribute(a, 'href', $urls().sidebar_plugin);
		set_attribute(a, 'title', $strings().sidebar_header_title);
		set_attribute(a_1, 'href', $urls().sidebar_discount);
	});

	root.hydrate_assign_locations(div);
	append($$anchor, div);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

Settings_1[FILENAME] = 'ui/lite/Settings.svelte';

function Settings_1($$anchor, $$props) {
	check_target(new.target);
	push$1($$props, true, Settings_1);

	const $settings_changed = () => (
		validate_store(settings_changed, 'settings_changed'),
		store_get(settings_changed, '$settings_changed', $$stores)
	);

	const $needs_refresh = () => (
		validate_store(needs_refresh, 'needs_refresh'),
		store_get(needs_refresh, '$needs_refresh', $$stores)
	);

	const $strings = () => (
		validate_store(strings, 'strings'),
		store_get(strings, '$strings', $$stores)
	);

	const $needs_access_keys = () => (
		validate_store(needs_access_keys, 'needs_access_keys'),
		store_get(needs_access_keys, '$needs_access_keys', $$stores)
	);

	const $settings = () => (
		validate_store(settings, 'settings'),
		store_get(settings, '$settings', $$stores)
	);

	const $defaultStorageProvider = () => (
		validate_store(defaultStorageProvider, 'defaultStorageProvider'),
		store_get(defaultStorageProvider, '$defaultStorageProvider', $$stores)
	);

	const $config = () => (
		validate_store(config, 'config'),
		store_get(config, '$config', $$stores)
	);

	const $current_settings = () => (
		validate_store(current_settings, 'current_settings'),
		store_get(current_settings, '$current_settings', $$stores)
	);

	const [$$stores, $$cleanup] = setup_stores();
	let init = prop($$props, 'init', 19, () => ({}));

	// During initialization set config store to passed in values to avoid undefined values in components during mount.
	// This saves having to do a lot of checking of values before use.
	// svelte-ignore state_referenced_locally
	config.set(init());

	pages.set(defaultPages);

	// Add Lite specific pages.
	addPages();

	setContext("sidebar", Sidebar);

	/**
	 * Handles state update event's changes to config.
	 *
	 * @param {Object} config
	 *
	 * @return {Promise<void>}
	 */
	async function handleStateUpdate(config) {
		if (config.upgrades.is_upgrading) {
			store_set(settingsLocked, true);

			const notification = {
				id: "as3cf-media-settings-locked",
				type: "warning",
				dismissible: false,
				only_show_on_tab: "media",
				heading: config.upgrades.locked_notifications[config.upgrades.running_upgrade],
				icon: "notification-locked.svg",
				plainHeading: true
			};

			notifications.add(notification);

			if ($settings_changed()) {
				settings.reset();
			}
		} else if ($needs_refresh()) {
			store_set(settingsLocked, true);

			const notification = {
				id: "as3cf-media-settings-locked",
				type: "warning",
				dismissible: false,
				only_show_on_tab: "media",
				heading: $strings().needs_refresh,
				icon: "notification-locked.svg",
				plainHeading: true
			};

			notifications.add(notification);
		} else {
			store_set(settingsLocked, false);
			notifications.delete("as3cf-media-settings-locked");
		}

		// Show a persistent error notice if bucket can't be accessed.
		if ($needs_access_keys() && (strict_equals($settings().provider, $defaultStorageProvider(), false) || strict_equals($settings().bucket.length, 0, false))) {
			const notification = {
				id: "as3cf-needs-access-keys",
				type: "error",
				dismissible: false,
				only_show_on_tab: "media",
				hide_on_parent: true,
				heading: $strings().needs_access_keys,
				plainHeading: true
			};

			notifications.add(notification);
		} else {
			notifications.delete("as3cf-needs-access-keys");
		}
	}

	// Catch changes to needing access credentials as soon as possible.
	user_pre_effect(() => {
		if ($needs_access_keys()) {
			handleStateUpdate($config());
		}
	});

	onMount(() => {
		// Make sure state dependent data is up-to-date.
		handleStateUpdate($config());

		// When state info is fetched we need some extra processing of the data.
		postStateUpdateCallbacks.update((_callables) => {
			return [..._callables, handleStateUpdate];
		});
	});

	// Make sure all inline notifications are in place.
	user_pre_effect(() => {
		settings_notifications.update((notices) => settingsNotifications.process(notices, $settings(), $current_settings(), $strings()));
	});

	var $$exports = { ...legacy_api() };

	add_svelte_meta(
		() => Settings($$anchor, {
			get header() {
				return Header_1;
			},

			children: wrap_snippet(Settings_1, ($$anchor, $$slotProps) => {
				add_svelte_meta(() => Pages($$anchor, { class: 'lite-wrapper' }), 'component', Settings_1, 124, 1, { componentTag: 'Pages' });
			}),
			$$slots: { default: true }
		}),
		'component',
		Settings_1,
		123,
		0,
		{ componentTag: 'Settings' }
	);

	var $$pop = pop($$exports);

	$$cleanup();

	return $$pop;
}

mount(
	Settings_1,
	{
		target: document.getElementById( "as3cf-settings" ),
		props: {
			init: as3cf_settings
		}
	}
);
//# sourceMappingURL=settings.js.map
