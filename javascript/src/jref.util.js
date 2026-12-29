/**
 * A name that's two or more `$` and `ref`. It's escaped: one `$` is removed
 * to get the name, so `$$ref` is the name `$ref`.
 */
export const escapedName = /^\$\$+ref$/;

// A name that's one or more `$` and `ref`, which is escaped when it's written
export const nameToEscape = /^\$+ref$/;

// Most names don't start with `$`, and checking that first is quicker than
// the pattern
export const DOLLAR = 0x24;

/** @type (name: string) => boolean */
export const isEscaped = (name) => name.charCodeAt(0) === DOLLAR && escapedName.test(name);

/** @type (name: string) => string */
export const unescapeNameFn = (name) => isEscaped(name) ? name.slice(1) : name;

/** @type (key: string) => string */
export const escapeNameFn = (/** @type {string} */ name) => nameToEscape.test(name) ? '$' + name: name;

/** @type (node: any) => any */
export function escapeKeys(node) {
	return transformKeys(node, escapeNameFn, new WeakMap());
}

/** @type (node: any) => any */
export function unescapeKeys(node) {
	return transformKeys(node, unescapeNameFn, new WeakMap());
}

/** @type (val: any) => boolean */
function isWrapperObject(val) {
  if (typeof val !== "object" || val === null) {
    return false;
  }

  const tag = Object.prototype.toString.call(val);
  return [
    "[object String]",
    "[object Number]",
    "[object Boolean]",
    "[object Symbol]",
    "[object BigInt]"
  ].includes(tag);
}

/** @type (node: any, transformKeyFn: function, visited: WeakMap<any,any>) => any */
function transformKeys(node, 
	transformKeyFn,
	visited) {
		
	// return node directly if null or not object
	if (node === null || typeof node !== 'object') {
	  return node;
	}
	
	if (node instanceof Date) {
	  return new Date(node.getTime());
	}
	if (node instanceof RegExp) {
	  return new RegExp(node.source, node.flags);
	}
	
	// If already visited return value
	if (visited.has(node)) {
	  return visited.get(node);
	}

	// Handle arrays
	if (Array.isArray(node)) {
	  /** @type {any[]} */
	  const newArr = [];
	  visited.set(node, newArr);
	  for (const item of node) {
	    newArr.push(transformKeys(item, transformKeyFn, visited));
	  }
	  return newArr;
	}
	
	// If it's a wrapper object then we structuredClone and we are done
	const isWrapperObj = isWrapperObject(node);
	const newObj = isWrapperObj ? structuredClone(node) : {};
	// In either case, use newObj for node in visited map
	visited.set(node, newObj);
	// Only non-wrapper objects need to do this
    if (!isWrapperObj) {
		for (const [key, value] of Object.entries(node)) {
		  const updatedKey = transformKeyFn(key);
		  newObj[updatedKey] = transformKeys(value, transformKeyFn, visited);
		}		
	}

	return newObj;	
}

