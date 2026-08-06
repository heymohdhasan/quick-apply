const ADAPTERS = {};

function getAdapter(hostname) {
  return ADAPTERS[hostname] || null;
}
