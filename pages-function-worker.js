------formdata-undici-064534117285
Content-Disposition: form-data; name="metadata"

{"main_module":"functionsWorker-0.23392567343861503.js"}
------formdata-undici-064534117285
Content-Disposition: form-data; name="functionsWorker-0.23392567343861503.js"; filename="functionsWorker-0.23392567343861503.js"
Content-Type: application/javascript+module

var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
__name(createNotImplementedError, "createNotImplementedError");
// @__NO_SIDE_EFFECTS__
function notImplemented(name) {
  const fn = /* @__PURE__ */ __name(() => {
    throw /* @__PURE__ */ createNotImplementedError(name);
  }, "fn");
  return Object.assign(fn, { __unenv__: true });
}
__name(notImplemented, "notImplemented");
// @__NO_SIDE_EFFECTS__
function notImplementedClass(name) {
  return class {
    __unenv__ = true;
    constructor() {
      throw new Error(`[unenv] ${name} is not implemented yet!`);
    }
  };
}
__name(notImplementedClass, "notImplementedClass");

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
var _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
var nodeTiming = {
  name: "node",
  entryType: "node",
  startTime: 0,
  duration: 0,
  nodeStart: 0,
  v8Start: 0,
  bootstrapComplete: 0,
  environment: 0,
  loopStart: 0,
  loopExit: 0,
  idleTime: 0,
  uvMetricsInfo: {
    loopCount: 0,
    events: 0,
    eventsWaiting: 0
  },
  detail: void 0,
  toJSON() {
    return this;
  }
};
var PerformanceEntry = class {
  static {
    __name(this, "PerformanceEntry");
  }
  __unenv__ = true;
  detail;
  entryType = "event";
  name;
  startTime;
  constructor(name, options) {
    this.name = name;
    this.startTime = options?.startTime || _performanceNow();
    this.detail = options?.detail;
  }
  get duration() {
    return _performanceNow() - this.startTime;
  }
  toJSON() {
    return {
      name: this.name,
      entryType: this.entryType,
      startTime: this.startTime,
      duration: this.duration,
      detail: this.detail
    };
  }
};
var PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
  static {
    __name(this, "PerformanceMark");
  }
  entryType = "mark";
  constructor() {
    super(...arguments);
  }
  get duration() {
    return 0;
  }
};
var PerformanceMeasure = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceMeasure");
  }
  entryType = "measure";
};
var PerformanceResourceTiming = class extends PerformanceEntry {
  static {
    __name(this, "PerformanceResourceTiming");
  }
  entryType = "resource";
  serverTiming = [];
  connectEnd = 0;
  connectStart = 0;
  decodedBodySize = 0;
  domainLookupEnd = 0;
  domainLookupStart = 0;
  encodedBodySize = 0;
  fetchStart = 0;
  initiatorType = "";
  name = "";
  nextHopProtocol = "";
  redirectEnd = 0;
  redirectStart = 0;
  requestStart = 0;
  responseEnd = 0;
  responseStart = 0;
  secureConnectionStart = 0;
  startTime = 0;
  transferSize = 0;
  workerStart = 0;
  responseStatus = 0;
};
var PerformanceObserverEntryList = class {
  static {
    __name(this, "PerformanceObserverEntryList");
  }
  __unenv__ = true;
  getEntries() {
    return [];
  }
  getEntriesByName(_name, _type) {
    return [];
  }
  getEntriesByType(type) {
    return [];
  }
};
var Performance = class {
  static {
    __name(this, "Performance");
  }
  __unenv__ = true;
  timeOrigin = _timeOrigin;
  eventCounts = /* @__PURE__ */ new Map();
  _entries = [];
  _resourceTimingBufferSize = 0;
  navigation = void 0;
  timing = void 0;
  timerify(_fn, _options) {
    throw createNotImplementedError("Performance.timerify");
  }
  get nodeTiming() {
    return nodeTiming;
  }
  eventLoopUtilization() {
    return {};
  }
  markResourceTiming() {
    return new PerformanceResourceTiming("");
  }
  onresourcetimingbufferfull = null;
  now() {
    if (this.timeOrigin === _timeOrigin) {
      return _performanceNow();
    }
    return Date.now() - this.timeOrigin;
  }
  clearMarks(markName) {
    this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
  }
  clearMeasures(measureName) {
    this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
  }
  clearResourceTimings() {
    this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
  }
  getEntries() {
    return this._entries;
  }
  getEntriesByName(name, type) {
    return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
  }
  getEntriesByType(type) {
    return this._entries.filter((e) => e.entryType === type);
  }
  mark(name, options) {
    const entry = new PerformanceMark(name, options);
    this._entries.push(entry);
    return entry;
  }
  measure(measureName, startOrMeasureOptions, endMark) {
    let start;
    let end;
    if (typeof startOrMeasureOptions === "string") {
      start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
      end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
    } else {
      start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
      end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
    }
    const entry = new PerformanceMeasure(measureName, {
      startTime: start,
      detail: {
        start,
        end
      }
    });
    this._entries.push(entry);
    return entry;
  }
  setResourceTimingBufferSize(maxSize) {
    this._resourceTimingBufferSize = maxSize;
  }
  addEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.addEventListener");
  }
  removeEventListener(type, listener, options) {
    throw createNotImplementedError("Performance.removeEventListener");
  }
  dispatchEvent(event) {
    throw createNotImplementedError("Performance.dispatchEvent");
  }
  toJSON() {
    return this;
  }
};
var PerformanceObserver = class {
  static {
    __name(this, "PerformanceObserver");
  }
  __unenv__ = true;
  static supportedEntryTypes = [];
  _callback = null;
  constructor(callback) {
    this._callback = callback;
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    throw createNotImplementedError("PerformanceObserver.disconnect");
  }
  observe(options) {
    throw createNotImplementedError("PerformanceObserver.observe");
  }
  bind(fn) {
    return fn;
  }
  runInAsyncScope(fn, thisArg, ...args) {
    return fn.call(thisArg, ...args);
  }
  asyncId() {
    return 0;
  }
  triggerAsyncId() {
    return 0;
  }
  emitDestroy() {
    return this;
  }
};
var performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
if (!("__unenv__" in performance)) {
  const proto = Performance.prototype;
  for (const key of Object.getOwnPropertyNames(proto)) {
    if (key !== "constructor" && !(key in performance)) {
      const desc = Object.getOwnPropertyDescriptor(proto, key);
      if (desc) {
        Object.defineProperty(performance, key, desc);
      }
    }
  }
}
globalThis.performance = performance;
globalThis.Performance = Performance;
globalThis.PerformanceEntry = PerformanceEntry;
globalThis.PerformanceMark = PerformanceMark;
globalThis.PerformanceMeasure = PerformanceMeasure;
globalThis.PerformanceObserver = PerformanceObserver;
globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
globalThis.PerformanceResourceTiming = PerformanceResourceTiming;

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/console.mjs
import { Writable } from "node:stream";

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/mock/noop.mjs
var noop_default = Object.assign(() => {
}, { __unenv__: true });

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/console.mjs
var _console = globalThis.console;
var _ignoreErrors = true;
var _stderr = new Writable();
var _stdout = new Writable();
var log = _console?.log ?? noop_default;
var info = _console?.info ?? log;
var trace = _console?.trace ?? info;
var debug = _console?.debug ?? log;
var table = _console?.table ?? log;
var error = _console?.error ?? log;
var warn = _console?.warn ?? error;
var createTask = _console?.createTask ?? /* @__PURE__ */ notImplemented("console.createTask");
var clear = _console?.clear ?? noop_default;
var count = _console?.count ?? noop_default;
var countReset = _console?.countReset ?? noop_default;
var dir = _console?.dir ?? noop_default;
var dirxml = _console?.dirxml ?? noop_default;
var group = _console?.group ?? noop_default;
var groupEnd = _console?.groupEnd ?? noop_default;
var groupCollapsed = _console?.groupCollapsed ?? noop_default;
var profile = _console?.profile ?? noop_default;
var profileEnd = _console?.profileEnd ?? noop_default;
var time = _console?.time ?? noop_default;
var timeEnd = _console?.timeEnd ?? noop_default;
var timeLog = _console?.timeLog ?? noop_default;
var timeStamp = _console?.timeStamp ?? noop_default;
var Console = _console?.Console ?? /* @__PURE__ */ notImplementedClass("console.Console");
var _times = /* @__PURE__ */ new Map();
var _stdoutErrorHandler = noop_default;
var _stderrErrorHandler = noop_default;

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/@cloudflare/unenv-preset/dist/runtime/node/console.mjs
var workerdConsole = globalThis["console"];
var {
  assert,
  clear: clear2,
  // @ts-expect-error undocumented public API
  context,
  count: count2,
  countReset: countReset2,
  // @ts-expect-error undocumented public API
  createTask: createTask2,
  debug: debug2,
  dir: dir2,
  dirxml: dirxml2,
  error: error2,
  group: group2,
  groupCollapsed: groupCollapsed2,
  groupEnd: groupEnd2,
  info: info2,
  log: log2,
  profile: profile2,
  profileEnd: profileEnd2,
  table: table2,
  time: time2,
  timeEnd: timeEnd2,
  timeLog: timeLog2,
  timeStamp: timeStamp2,
  trace: trace2,
  warn: warn2
} = workerdConsole;
Object.assign(workerdConsole, {
  Console,
  _ignoreErrors,
  _stderr,
  _stderrErrorHandler,
  _stdout,
  _stdoutErrorHandler,
  _times
});
var console_default = workerdConsole;

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-console
globalThis.console = console_default;

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/process/hrtime.mjs
var hrtime = /* @__PURE__ */ Object.assign(/* @__PURE__ */ __name(function hrtime2(startTime) {
  const now = Date.now();
  const seconds = Math.trunc(now / 1e3);
  const nanos = now % 1e3 * 1e6;
  if (startTime) {
    let diffSeconds = seconds - startTime[0];
    let diffNanos = nanos - startTime[0];
    if (diffNanos < 0) {
      diffSeconds = diffSeconds - 1;
      diffNanos = 1e9 + diffNanos;
    }
    return [diffSeconds, diffNanos];
  }
  return [seconds, nanos];
}, "hrtime"), { bigint: /* @__PURE__ */ __name(function bigint() {
  return BigInt(Date.now() * 1e6);
}, "bigint") });

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/process/process.mjs
import { EventEmitter } from "node:events";

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/tty/read-stream.mjs
var ReadStream = class {
  static {
    __name(this, "ReadStream");
  }
  fd;
  isRaw = false;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  setRawMode(mode) {
    this.isRaw = mode;
    return this;
  }
};

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/tty/write-stream.mjs
var WriteStream = class {
  static {
    __name(this, "WriteStream");
  }
  fd;
  columns = 80;
  rows = 24;
  isTTY = false;
  constructor(fd) {
    this.fd = fd;
  }
  clearLine(dir3, callback) {
    callback && callback();
    return false;
  }
  clearScreenDown(callback) {
    callback && callback();
    return false;
  }
  cursorTo(x, y, callback) {
    callback && typeof callback === "function" && callback();
    return false;
  }
  moveCursor(dx, dy, callback) {
    callback && callback();
    return false;
  }
  getColorDepth(env2) {
    return 1;
  }
  hasColors(count3, env2) {
    return false;
  }
  getWindowSize() {
    return [this.columns, this.rows];
  }
  write(str, encoding, cb) {
    if (str instanceof Uint8Array) {
      str = new TextDecoder().decode(str);
    }
    try {
      console.log(str);
    } catch {
    }
    cb && typeof cb === "function" && cb();
    return false;
  }
};

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/process/node-version.mjs
var NODE_VERSION = "22.14.0";

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/unenv/dist/runtime/node/internal/process/process.mjs
var Process = class _Process extends EventEmitter {
  static {
    __name(this, "Process");
  }
  env;
  hrtime;
  nextTick;
  constructor(impl) {
    super();
    this.env = impl.env;
    this.hrtime = impl.hrtime;
    this.nextTick = impl.nextTick;
    for (const prop of [...Object.getOwnPropertyNames(_Process.prototype), ...Object.getOwnPropertyNames(EventEmitter.prototype)]) {
      const value = this[prop];
      if (typeof value === "function") {
        this[prop] = value.bind(this);
      }
    }
  }
  // --- event emitter ---
  emitWarning(warning, type, code) {
    console.warn(`${code ? `[${code}] ` : ""}${type ? `${type}: ` : ""}${warning}`);
  }
  emit(...args) {
    return super.emit(...args);
  }
  listeners(eventName) {
    return super.listeners(eventName);
  }
  // --- stdio (lazy initializers) ---
  #stdin;
  #stdout;
  #stderr;
  get stdin() {
    return this.#stdin ??= new ReadStream(0);
  }
  get stdout() {
    return this.#stdout ??= new WriteStream(1);
  }
  get stderr() {
    return this.#stderr ??= new WriteStream(2);
  }
  // --- cwd ---
  #cwd = "/";
  chdir(cwd2) {
    this.#cwd = cwd2;
  }
  cwd() {
    return this.#cwd;
  }
  // --- dummy props and getters ---
  arch = "";
  platform = "";
  argv = [];
  argv0 = "";
  execArgv = [];
  execPath = "";
  title = "";
  pid = 200;
  ppid = 100;
  get version() {
    return `v${NODE_VERSION}`;
  }
  get versions() {
    return { node: NODE_VERSION };
  }
  get allowedNodeEnvironmentFlags() {
    return /* @__PURE__ */ new Set();
  }
  get sourceMapsEnabled() {
    return false;
  }
  get debugPort() {
    return 0;
  }
  get throwDeprecation() {
    return false;
  }
  get traceDeprecation() {
    return false;
  }
  get features() {
    return {};
  }
  get release() {
    return {};
  }
  get connected() {
    return false;
  }
  get config() {
    return {};
  }
  get moduleLoadList() {
    return [];
  }
  constrainedMemory() {
    return 0;
  }
  availableMemory() {
    return 0;
  }
  uptime() {
    return 0;
  }
  resourceUsage() {
    return {};
  }
  // --- noop methods ---
  ref() {
  }
  unref() {
  }
  // --- unimplemented methods ---
  umask() {
    throw createNotImplementedError("process.umask");
  }
  getBuiltinModule() {
    return void 0;
  }
  getActiveResourcesInfo() {
    throw createNotImplementedError("process.getActiveResourcesInfo");
  }
  exit() {
    throw createNotImplementedError("process.exit");
  }
  reallyExit() {
    throw createNotImplementedError("process.reallyExit");
  }
  kill() {
    throw createNotImplementedError("process.kill");
  }
  abort() {
    throw createNotImplementedError("process.abort");
  }
  dlopen() {
    throw createNotImplementedError("process.dlopen");
  }
  setSourceMapsEnabled() {
    throw createNotImplementedError("process.setSourceMapsEnabled");
  }
  loadEnvFile() {
    throw createNotImplementedError("process.loadEnvFile");
  }
  disconnect() {
    throw createNotImplementedError("process.disconnect");
  }
  cpuUsage() {
    throw createNotImplementedError("process.cpuUsage");
  }
  setUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.setUncaughtExceptionCaptureCallback");
  }
  hasUncaughtExceptionCaptureCallback() {
    throw createNotImplementedError("process.hasUncaughtExceptionCaptureCallback");
  }
  initgroups() {
    throw createNotImplementedError("process.initgroups");
  }
  openStdin() {
    throw createNotImplementedError("process.openStdin");
  }
  assert() {
    throw createNotImplementedError("process.assert");
  }
  binding() {
    throw createNotImplementedError("process.binding");
  }
  // --- attached interfaces ---
  permission = { has: /* @__PURE__ */ notImplemented("process.permission.has") };
  report = {
    directory: "",
    filename: "",
    signal: "SIGUSR2",
    compact: false,
    reportOnFatalError: false,
    reportOnSignal: false,
    reportOnUncaughtException: false,
    getReport: /* @__PURE__ */ notImplemented("process.report.getReport"),
    writeReport: /* @__PURE__ */ notImplemented("process.report.writeReport")
  };
  finalization = {
    register: /* @__PURE__ */ notImplemented("process.finalization.register"),
    unregister: /* @__PURE__ */ notImplemented("process.finalization.unregister"),
    registerBeforeExit: /* @__PURE__ */ notImplemented("process.finalization.registerBeforeExit")
  };
  memoryUsage = Object.assign(() => ({
    arrayBuffers: 0,
    rss: 0,
    external: 0,
    heapTotal: 0,
    heapUsed: 0
  }), { rss: /* @__PURE__ */ __name(() => 0, "rss") });
  // --- undefined props ---
  mainModule = void 0;
  domain = void 0;
  // optional
  send = void 0;
  exitCode = void 0;
  channel = void 0;
  getegid = void 0;
  geteuid = void 0;
  getgid = void 0;
  getgroups = void 0;
  getuid = void 0;
  setegid = void 0;
  seteuid = void 0;
  setgid = void 0;
  setgroups = void 0;
  setuid = void 0;
  // internals
  _events = void 0;
  _eventsCount = void 0;
  _exiting = void 0;
  _maxListeners = void 0;
  _debugEnd = void 0;
  _debugProcess = void 0;
  _fatalException = void 0;
  _getActiveHandles = void 0;
  _getActiveRequests = void 0;
  _kill = void 0;
  _preload_modules = void 0;
  _rawDebug = void 0;
  _startProfilerIdleNotifier = void 0;
  _stopProfilerIdleNotifier = void 0;
  _tickCallback = void 0;
  _disconnect = void 0;
  _handleQueue = void 0;
  _pendingMessage = void 0;
  _channel = void 0;
  _send = void 0;
  _linkedBinding = void 0;
};

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/@cloudflare/unenv-preset/dist/runtime/node/process.mjs
var globalProcess = globalThis["process"];
var getBuiltinModule = globalProcess.getBuiltinModule;
var workerdProcess = getBuiltinModule("node:process");
var unenvProcess = new Process({
  env: globalProcess.env,
  hrtime,
  // `nextTick` is available from workerd process v1
  nextTick: workerdProcess.nextTick
});
var { exit, features, platform } = workerdProcess;
var {
  _channel,
  _debugEnd,
  _debugProcess,
  _disconnect,
  _events,
  _eventsCount,
  _exiting,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _handleQueue,
  _kill,
  _linkedBinding,
  _maxListeners,
  _pendingMessage,
  _preload_modules,
  _rawDebug,
  _send,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  arch,
  argv,
  argv0,
  assert: assert2,
  availableMemory,
  binding,
  channel,
  chdir,
  config,
  connected,
  constrainedMemory,
  cpuUsage,
  cwd,
  debugPort,
  disconnect,
  dlopen,
  domain,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exitCode,
  finalization,
  getActiveResourcesInfo,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getMaxListeners,
  getuid,
  hasUncaughtExceptionCaptureCallback,
  hrtime: hrtime3,
  initgroups,
  kill,
  listenerCount,
  listeners,
  loadEnvFile,
  mainModule,
  memoryUsage,
  moduleLoadList,
  nextTick,
  off,
  on,
  once,
  openStdin,
  permission,
  pid,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  reallyExit,
  ref,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  send,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setMaxListeners,
  setSourceMapsEnabled,
  setuid,
  setUncaughtExceptionCaptureCallback,
  sourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  throwDeprecation,
  title,
  traceDeprecation,
  umask,
  unref,
  uptime,
  version,
  versions
} = unenvProcess;
var _process = {
  abort,
  addListener,
  allowedNodeEnvironmentFlags,
  hasUncaughtExceptionCaptureCallback,
  setUncaughtExceptionCaptureCallback,
  loadEnvFile,
  sourceMapsEnabled,
  arch,
  argv,
  argv0,
  chdir,
  config,
  connected,
  constrainedMemory,
  availableMemory,
  cpuUsage,
  cwd,
  debugPort,
  dlopen,
  disconnect,
  emit,
  emitWarning,
  env,
  eventNames,
  execArgv,
  execPath,
  exit,
  finalization,
  features,
  getBuiltinModule,
  getActiveResourcesInfo,
  getMaxListeners,
  hrtime: hrtime3,
  kill,
  listeners,
  listenerCount,
  memoryUsage,
  nextTick,
  on,
  off,
  once,
  pid,
  platform,
  ppid,
  prependListener,
  prependOnceListener,
  rawListeners,
  release,
  removeAllListeners,
  removeListener,
  report,
  resourceUsage,
  setMaxListeners,
  setSourceMapsEnabled,
  stderr,
  stdin,
  stdout,
  title,
  throwDeprecation,
  traceDeprecation,
  umask,
  uptime,
  version,
  versions,
  // @ts-expect-error old API
  domain,
  initgroups,
  moduleLoadList,
  reallyExit,
  openStdin,
  assert: assert2,
  binding,
  send,
  exitCode,
  channel,
  getegid,
  geteuid,
  getgid,
  getgroups,
  getuid,
  setegid,
  seteuid,
  setgid,
  setgroups,
  setuid,
  permission,
  mainModule,
  _events,
  _eventsCount,
  _exiting,
  _maxListeners,
  _debugEnd,
  _debugProcess,
  _fatalException,
  _getActiveHandles,
  _getActiveRequests,
  _kill,
  _preload_modules,
  _rawDebug,
  _startProfilerIdleNotifier,
  _stopProfilerIdleNotifier,
  _tickCallback,
  _disconnect,
  _handleQueue,
  _pendingMessage,
  _channel,
  _send,
  _linkedBinding
};
var process_default = _process;

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/_virtual_unenv_global_polyfill-@cloudflare-unenv-preset-node-process
globalThis.process = process_default;

// ../lib/brand.js
var BRAND_NAME = "NepaliAiAgent";

// ../lib/social-preview.js
var PUBLIC_ORIGIN = "https://nepaliaiagent.pages.dev";
var topicIds = { "story_313d9396a4bac50b800b": "parliament", "story_8c2c17e514fb829f8402": "credit" };
var THUMBNAIL_TOPICS = ["national", "international", "tech", "market", "economy", "employment", "society", "education", "health", "environment", "tourism", "sports", "entertainment", "opinion", "parliament", "credit", "newsroom", "clinic-fees", "justice", "roads", "weather"];
function socialTopic(story = {}) {
  const id = story.id || "", headline = typeof story.headline_ne === "string" ? story.headline_ne : story.headline?.ne || "";
  if (topicIds[id]) return topicIds[id];
  if (/ओपिडी|ओपीडी|\bOPD\b|परामर्श शुल्क|consultation fee/iu.test(headline)) return "clinic-fees";
  if (/अभियोग|प्रत्यर्पण|अदालत|manslaughter|extradition|\bcourt\b/iu.test(headline)) return "justice";
  if (/सडक|राजमार्ग|यातायात|highway|\broad\b/iu.test(headline)) return "roads";
  if (/हिमपात|वर्षा|बाढी|मौसम|flood|weather|snowfall/iu.test(headline)) return "weather";
  if (/प्रतिनिधिसभा|संसद्|संसदीय|अधिवेशन/.test(headline)) return "parliament";
  if (/कर्जा|ब्याजदर|बैंकिङ/.test(headline)) return "credit";
  const cat = story.category === "politics" ? "national" : story.category;
  return THUMBNAIL_TOPICS.includes(cat) ? cat : "opinion";
}
__name(socialTopic, "socialTopic");
var socialImagePath = /* @__PURE__ */ __name((story) => "/og/" + socialTopic(story) + ".png", "socialImagePath");
function shortStoryPath(story, lang = "ne") {
  const id = String(story.id || "");
  if (/^story_[0-9a-f]{20}$/.test(id)) return "/" + (lang === "en" ? "e" : "n") + "/" + id.slice(6);
  if (/^launch-[a-z]+$/.test(id)) return "/" + (lang === "en" ? "f" : "l") + "/" + id.slice(7);
  return "/" + (lang === "en" ? "en" : "ne") + (id.startsWith("story-") ? "/story/" + encodeURIComponent(id) + "/" : "/story/read/?id=" + encodeURIComponent(id));
}
__name(shortStoryPath, "shortStoryPath");
var normalizeStoryId = /* @__PURE__ */ __name((id) => /^[0-9a-f]{20}$/.test(String(id)) ? "story_" + id : String(id || ""), "normalizeStoryId");

// ../worker/story-share.js
function escapeAttribute(v) {
  return String(v || "").replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#39;");
}
__name(escapeAttribute, "escapeAttribute");
function shareMetadata(story, canonical) {
  const lang = new URL(canonical).pathname.startsWith("/en/") ? "en" : "ne";
  const image = escapeAttribute(PUBLIC_ORIGIN + socialImagePath(story)), title2 = escapeAttribute(story.headline_ne);
  const flat = String(story.summary_ne || "").replace(/\s+/gu, " ").trim();
  const desc = escapeAttribute(flat.length <= 300 ? flat : flat.slice(0, 300).replace(/\s+\S*$/u, "") + "\u2026");
  const url = escapeAttribute(canonical), alias = story.id ? escapeAttribute(PUBLIC_ORIGIN + shortStoryPath(story, lang)) : url;
  const alt = escapeAttribute("\u0938\u093E\u0902\u0915\u0947\u0924\u093F\u0915 \u0938\u092E\u094D\u092A\u093E\u0926\u0915\u0940\u092F \u091A\u093F\u0924\u094D\u0930: " + story.headline_ne);
  const published = Number(story.published_at), modified = Number(story.updated_at);
  const iso = /* @__PURE__ */ __name((n) => Number.isFinite(n) && n > 0 && n < 253402300799 ? new Date(n * 1e3).toISOString() : null, "iso");
  const dateTag = /* @__PURE__ */ __name((prop, value) => value ? '<meta property="article:' + prop + '_time" content="' + value + '">' : "", "dateTag");
  return "<title>" + title2 + " | " + BRAND_NAME + '</title><meta name="description" content="' + desc + '"><link rel="canonical" href="' + url + '"><meta property="og:type" content="article"><meta property="og:locale" content="ne_NP"><meta property="og:site_name" content="' + BRAND_NAME + '"><meta property="og:title" content="' + title2 + '"><meta property="og:description" content="' + desc + '"><meta property="og:url" content="' + alias + '"><meta property="og:image" content="' + image + '"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' + alt + '">' + dateTag("published", iso(published)) + dateTag("modified", iso(modified)) + '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + image + '"><meta name="twitter:image:alt" content="' + alt + '"><meta name="twitter:title" content="' + title2 + '"><meta name="twitter:description" content="' + desc + '">';
}
__name(shareMetadata, "shareMetadata");
async function renderSharedStory(env2, request, ctx) {
  const url = new URL(request.url), id = normalizeStoryId(url.searchParams.get("id") || "");
  if (!/^[\p{L}\p{M}\p{N}_-]{1,180}$/u.test(id) || !["GET", "HEAD"].includes(request.method)) return env2.ASSETS.fetch(request);
  const canonical = url.origin + url.pathname + "?id=" + encodeURIComponent(id), key = new Request(canonical + "&appearance=share-v4");
  if (request.method === "GET") {
    const hit = await caches.default.match(key);
    if (hit) return hit;
  }
  const asset = await env2.ASSETS.fetch(request);
  if (!asset.ok || !asset.headers.get("content-type")?.includes("text/html")) return asset;
  const bundle = await env2.PUBLIC_CACHE.get("story:" + id, "json");
  if (!bundle?.story?.headline_ne || bundle.story.id !== id && bundle.story.slug !== id) return asset;
  const publicCanonical = bundle.story.id ? PUBLIC_ORIGIN + url.pathname + "?id=" + encodeURIComponent(bundle.story.id) : canonical;
  const response = new HTMLRewriter().on('title,meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"],meta[property^="article:"]', { element(e) {
    e.remove();
  } }).on("head", { element(e) {
    e.append(shareMetadata(bundle.story, publicCanonical), { html: true });
  } }).transform(asset);
  const headers3 = new Headers(response.headers);
  headers3.set("cache-control", "public,max-age=300,s-maxage=300");
  headers3.delete("etag");
  headers3.delete("content-length");
  const result = new Response(response.body, { status: response.status, headers: headers3 });
  if (request.method === "GET") ctx.waitUntil(caches.default.put(key, result.clone()).catch(() => {
  }));
  return result;
}
__name(renderSharedStory, "renderSharedStory");

// ../worker/abstract-share.js
function abstractMetadata(item, locale) {
  const lang = locale === "en" ? "en" : "ne";
  const title2 = escapeAttribute(item.title_ne), desc = escapeAttribute(item.dek_ne);
  const canonical = PUBLIC_ORIGIN + "/" + lang + "/abstract/read/?id=" + encodeURIComponent(item.id);
  const image = PUBLIC_ORIGIN + "/og/opinion.png";
  return "<title>" + title2 + " | " + BRAND_NAME + '</title><meta name="description" content="' + desc + '"><link rel="canonical" href="' + canonical + '"><meta property="og:type" content="article"><meta property="og:site_name" content="' + BRAND_NAME + '"><meta property="og:locale" content="ne_NP"><meta property="og:title" content="' + title2 + '"><meta property="og:description" content="' + desc + '"><meta property="og:url" content="' + canonical + '"><meta property="og:image" content="' + image + '"><meta name="twitter:card" content="summary_large_image">';
}
__name(abstractMetadata, "abstractMetadata");
async function renderSharedAbstract(context2, locale) {
  const { env: env2, request, next, waitUntil } = context2;
  if (!["GET", "HEAD"].includes(request.method)) return next();
  const url = new URL(request.url), id = url.searchParams.get("id");
  if (!id || !/^abstract_\d{8}_[12]$/.test(id) || !env2.PUBLIC_CACHE) return next();
  const key = new Request(url.origin + url.pathname + "?id=" + id + "&appearance=abstract-v1");
  if (request.method === "GET") {
    const hit = await caches.default.match(key);
    if (hit) return hit;
  }
  const asset = await next();
  if (!asset.ok || !asset.headers.get("content-type")?.includes("text/html")) return asset;
  let bundle;
  try {
    bundle = await env2.PUBLIC_CACHE.get("abstract-article:" + id, "json");
  } catch {
    return asset;
  }
  if (bundle?.article?.id !== id || typeof bundle.article.title_ne !== "string" || typeof bundle.article.dek_ne !== "string") return asset;
  const rewritten = new HTMLRewriter().on('title,meta[name="robots"],meta[name="description"],link[rel="canonical"],meta[property^="og:"],meta[name^="twitter:"]', { element(e) {
    e.remove();
  } }).on("head", { element(e) {
    e.append(abstractMetadata(bundle.article, locale), { html: true });
  } }).transform(asset);
  const headers3 = new Headers(rewritten.headers);
  headers3.set("cache-control", "public,max-age=300,s-maxage=300");
  headers3.delete("etag");
  headers3.delete("content-length");
  const result = new Response(request.method === "HEAD" ? null : rewritten.body, { status: rewritten.status, headers: headers3 });
  if (request.method === "GET") waitUntil(caches.default.put(key, result.clone()).catch(() => {
  }));
  return result;
}
__name(renderSharedAbstract, "renderSharedAbstract");

// en/abstract/read.js
var onRequest = /* @__PURE__ */ __name((context2) => renderSharedAbstract(context2, "en"), "onRequest");

// en/story/read.js
var onRequest2 = /* @__PURE__ */ __name(({ request, env: env2, waitUntil, next }) => renderSharedStory({ ...env2, ASSETS: { fetch: /* @__PURE__ */ __name(() => next(), "fetch") } }, request, { waitUntil }), "onRequest");

// ne/abstract/read.js
var onRequest3 = /* @__PURE__ */ __name((context2) => renderSharedAbstract(context2, "ne"), "onRequest");

// ne/story/read.js
var onRequest4 = /* @__PURE__ */ __name(({ request, env: env2, waitUntil, next }) => renderSharedStory({ ...env2, ASSETS: { fetch: /* @__PURE__ */ __name(() => next(), "fetch") } }, request, { waitUntil }), "onRequest");

// ../worker/story-links.js
var shortPrefixes = { n: "ne", e: "en", l: "ne", f: "en" };
function articleRedirect(pathname) {
  const short = /^\/(n|e|l|f)\/([a-z0-9]+)\/?$/.exec(pathname);
  if (short) {
    const [, prefix, value] = short, lang = shortPrefixes[prefix];
    if (prefix === "l" || prefix === "f") return /^[a-z]+$/.test(value) ? "/" + lang + "/story/launch-" + value + "/" : null;
    return /^[0-9a-f]{20}$/.test(value) ? "/" + lang + "/story/read/?id=" + normalizeStoryId(value) : null;
  }
  const old = /^\/(ne|en)\/story\/(story_[a-z0-9_-]{1,150})\/?$/.exec(pathname);
  return old ? "/" + old[1] + "/story/read/?id=" + encodeURIComponent(old[2]) : null;
}
__name(articleRedirect, "articleRedirect");
function redirectArticleRequest(request) {
  if (!["GET", "HEAD"].includes(request.method)) return null;
  const path = articleRedirect(new URL(request.url).pathname);
  return path ? new Response(null, { status: 302, headers: { location: path, "cache-control": "public,max-age=300" } }) : null;
}
__name(redirectArticleRequest, "redirectArticleRequest");
var onArticleAlias = /* @__PURE__ */ __name(({ request, next }) => redirectArticleRequest(request) || next(), "onArticleAlias");

// ../worker/public-projection.js
var restricted = /* @__PURE__ */ new Set(["provider", "model", "agent_version", "agentVersion", "receipt", "receipt_pin", "previous_receipt_pin", "request_count", "actual_tokens", "latency_ms", "elapsed_ms", "run_id", "run", "operation_key", "lease_token", "lease_until", "next_attempt_at", "valid_until", "reason", "error", "metadata_json", "metadata", "content_hash", "raw_text", "raw_html", "tick_minutes", "minimum_interval_minutes", "max_feeds_per_tick", "runs", "attempts", "full_rebuild", "origin", "api_key", "apikey", "secret", "authorization", "token", "repository", "repo", "repo_url", "github_url", "worker_id", "account_id", "database_id", "namespace_id", "binding", "bindings", "headers"]);
var sensitiveText = /(?:github\.com\/aprashnasuraj|workers\.dev|agentnews\.internal|\b(?:api[_ -]?key|bearer token|lease.token|execution.fence|inference_retry|quota exceeded|backoff|truncated_model_output|NEPALI_HONORIFIC)\b)/i;
function publicProjection(value) {
  if (Array.isArray(value)) return value.map(publicProjection);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (key === "editorial_credit" || restricted.has(key) || /secret|credential|password|api[_-]?key|receipt[_-]?pin/i.test(key)) continue;
      if ((key === "message" || key === "message_ne") && typeof v === "string" && sensitiveText.test(v)) {
        out[key] = "\u0938\u092E\u093E\u091A\u093E\u0930\u0915\u0915\u094D\u0937\u092E\u093E \u0915\u093E\u092E \u091C\u093E\u0930\u0940 \u091B\u0964";
        continue;
      }
      out[key] = publicProjection(v);
    }
    if (typeof value.id === "string" && Number.isFinite(value.published_at) && (/^story_[a-z0-9_-]+$/.test(value.id) && typeof value.headline_ne === "string" || /^morning_\d{8}$/u.test(value.id) && typeof value.title_ne === "string" || /^abstract_\d{8}_[12]$/u.test(value.id) && typeof value.title_ne === "string" && ["agent", "editorial"].includes(value.provenance))) {
      const names = { nvidia: "NVIDIA", groq: "Groq", google: "Google", openrouter: "OpenRouter", gemini: "Google", cerebras: "Cerebras", cloudflare: "Cloudflare", kilo: "Kilo", openai: "OpenAI", anthropic: "Anthropic", "editorial-repair": "Editorial revision" };
      const provider = Object.hasOwn(names, value.provider) ? names[value.provider] : null, model = value.model;
      if (provider && typeof model === "string" && /^[a-z0-9][a-z0-9._:/-]{0,149}$/i.test(model)) out.editorial_credit = provider + " / " + model;
    }
    return out;
  }
  return value;
}
__name(publicProjection, "publicProjection");

// api/public/[[path]].js
async function onRequest5(context2) {
  if (context2.request.method !== "GET" && context2.request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
  const parts = context2.params.path ? (Array.isArray(context2.params.path) ? context2.params.path.join("/") : String(context2.params.path)).split("/").filter(Boolean) : [];
  let key = null;
  if (parts[0] === "index") key = "public:index:v1";
  else if (parts.length === 2 && parts[0] === "collective-project" && /^c-[a-z0-9]+$/.test(parts[1])) key = "collective-project:" + parts[1];
  else if (parts.length === 1 && parts[0] === "morning-thought") key = "public:morning-thought:v1";
  else if (parts.length === 1 && parts[0] === "activity") key = "public:activity:v1";
  else if (parts[0] === "accountability" && parts.length === 2 && ["prediction", "debate"].includes(parts[1])) key = "public:accountability:" + parts[1] + ":v1";
  else if (parts[0] === "fun") key = "public:fun:v1";
  else if (parts.length === 1 && parts[0] === "abstract-articles") key = "public:abstract-articles:v1";
  else if (parts.length === 2 && parts[0] === "abstract-article" && /^abstract_\d{8}_[12]$/u.test(parts[1])) key = "abstract-article:" + parts[1];
  else if (parts[0] === "poems") key = "public:poems:v1";
  else if (parts[0] === "poem" && parts[1] === "today") key = "public:poem:today:v1";
  else if (parts[0] === "poem" && parts[1]) key = "poem:" + decodeURIComponent(parts.slice(1).join("/"));
  else if (parts[0] === "story" && parts[1]) key = "story:" + normalizeStoryId(decodeURIComponent(parts.slice(1).join("/")));
  if (!key) return new Response(JSON.stringify({ ok: false, error: "not found" }), { status: 404, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public,max-age=60" } });
  const cacheKey = new Request(new URL(context2.request.url).origin + "/api/public/" + parts.map(encodeURIComponent).join("/") + "?presentation=reader-v4");
  if (context2.request.method === "GET") {
    const hit = await caches.default.match(cacheKey);
    if (hit) return hit;
  }
  const value = await context2.env.PUBLIC_CACHE.get(key);
  if (!value) return new Response(JSON.stringify({ ok: false, error: "snapshot not found" }), { status: 404, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public,max-age=30" } });
  let clean;
  try {
    clean = JSON.stringify(publicProjection(JSON.parse(value)));
  } catch {
    return new Response("Content unavailable", { status: 503 });
  }
  const response = new Response(context2.request.method === "HEAD" ? null : clean, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": key === "public:activity:v1" || key === "public:morning-thought:v1" ? "public,max-age=30,s-maxage=30" : "public,max-age=300,stale-while-revalidate=86400", "x-content-type-options": "nosniff" } });
  if (context2.request.method === "GET") context2.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {
  }));
  return response;
}
__name(onRequest5, "onRequest");

// thought/[date].js
var HOME = "https://nepaliaiagent.pages.dev";
var CATALOG = "public:morning-thought:v1";
var art = { date: "2026-12-18", path: "/og/morning-thought-20261218.jpg", alt: "\u0932\u094B\u0915\u0924\u093E \u0915\u093E\u0917\u091C\u092E\u093E \u092A\u0947\u0928\u094D\u0938\u093F\u0932\u0915\u094B \u0938\u0940\u0927\u093E \u0930\u0947\u0916\u093E \u092E\u0947\u091F\u093F\u090F\u0915\u094B \u0920\u093E\u0909\u0901\u092C\u093E\u091F \u0905\u0930\u094D\u0915\u094B \u0926\u093F\u0936\u093E\u0924\u093F\u0930 \u092E\u094B\u0921\u093F\u090F\u0915\u094B \u091A\u093F\u0924\u094D\u0930\u0964" };
var text = /* @__PURE__ */ __name((v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "text");
var headers = { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", "referrer-policy": "strict-origin-when-cross-origin" };
var notFound = /* @__PURE__ */ __name(() => new Response("\u092F\u094B \u092E\u093F\u0924\u093F\u0915\u094B \u092C\u093F\u0939\u093E\u0928\u0915\u094B \u0935\u093F\u091A\u093E\u0930 \u092D\u0947\u091F\u093F\u090F\u0928\u0964", { status: 404, headers: { ...headers, "cache-control": "no-store", "x-robots-tag": "noindex" } }), "notFound");
var parse = /* @__PURE__ */ __name((v) => v ? JSON.parse(v) : null, "parse");
var dateIsValid = /* @__PURE__ */ __name((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d, "dateIsValid");
var speechDate = new Intl.DateTimeFormat("ne-NP", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kathmandu" });
async function onRequest6({ request, env: env2, params }) {
  if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  const date = params.date;
  if (!dateIsValid(date)) return notFound();
  let item;
  try {
    item = parse(await env2.PUBLIC_CACHE.get("public:morning-thought:" + date))?.item;
    if (!item) item = parse(await env2.PUBLIC_CACHE.get(CATALOG))?.items?.find((x) => x.day === date);
  } catch {
    return new Response("\u0905\u0939\u093F\u0932\u0947 \u0935\u093F\u091A\u093E\u0930 \u0909\u092A\u0932\u092C\u094D\u0927 \u092D\u090F\u0928\u0964", { status: 503, headers });
  }
  if (item?.day !== date || !Number.isFinite(item.published_at) || !["title_ne", "thought_ne", "question_ne"].every((k) => typeof item[k] === "string" && item[k].length > 0 && item[k].length < 2e3)) return notFound();
  const safe = publicProjection(item), url = HOME + "/thought/" + date + "/", title2 = text(safe.title_ne), question = text(safe.question_ne), when = new Date(safe.published_at * 1e3);
  if (!Number.isFinite(when.getTime())) return notFound();
  const viaWhatsApp = "https://wa.me/?text=" + encodeURIComponent(safe.title_ne + "\n" + safe.question_ne + "\n" + url);
  const viaFacebook = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url);
  const byline = safe.editorial_credit ? "<span>" + text(safe.editorial_credit) + "</span>" : "";
  const paragraphs = safe.thought_ne.split(/\u2028+|\n\s*\n/u).filter(Boolean).map((p) => '<p class="thought">' + text(p) + "</p>").join("");
  const illustrated = date === art.date && safe.title_ne === "\u0906\u092B\u0942 \u0917\u0932\u0924 \u0920\u0939\u0930\u093F\u0928\u0947 \u0922\u094B\u0915\u093E";
  const imageMeta = illustrated ? '<meta property="og:image" content="' + HOME + art.path + '"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="' + text(art.alt) + '"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + HOME + art.path + '"><meta name="twitter:image:alt" content="' + text(art.alt) + '">' : '<meta property="og:image" content="' + HOME + '/og/newsroom.png"><meta name="twitter:card" content="summary">';
  const illustration = illustrated ? '<figure class="hero"><img src="' + art.path + '" width="1200" height="630" fetchpriority="high" alt="' + text(art.alt) + '"><figcaption>\u0938\u092E\u094D\u092A\u093E\u0926\u0915\u0940\u092F \u091A\u093F\u0924\u094D\u0930</figcaption></figure>' : "";
  const revised = safe.editorially_revised ? "<span>\u0938\u092E\u094D\u092A\u093E\u0926\u0915\u0940\u092F \u092A\u0930\u093F\u092E\u093E\u0930\u094D\u091C\u0928\u0938\u0939\u093F\u0924</span>" : "";
  const body = `<!doctype html><html lang="ne"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title2} | \u092C\u093F\u0939\u093E\u0928\u0915\u094B \u0935\u093F\u091A\u093E\u0930 \xB7 NepaliAiAgent</title><meta name="description" content="${question}"><link rel="canonical" href="${url}"><meta property="og:type" content="article"><meta property="og:title" content="${title2}"><meta property="og:description" content="${question}"><meta property="og:url" content="${url}"><meta property="og:locale" content="ne_NP"><meta property="og:site_name" content="NepaliAiAgent">${imageMeta}<style>html{color:#212620;background:#faf7ee;font:18px/1.75 system-ui,sans-serif}body{margin:0}main,nav{box-sizing:border-box;width:min(100%,43rem);margin:auto;padding:1rem clamp(1rem,6vw,2.5rem)}nav{border-bottom:1px solid #d6cbb0}a{color:#085448}a:focus-visible{outline:3px solid #946215;outline-offset:3px}h1{line-height:1.35;font-size:clamp(1.9rem,6vw,3.15rem);margin:.35em 0}.kicker,.byline,.share{font-size:.86rem}.byline,.share{display:flex;gap:.5rem 1rem;flex-wrap:wrap}.byline{color:#414638}.hero{margin:1.4rem 0}.hero img{display:block;width:100%;height:auto;border-radius:.35rem}.hero figcaption{font-size:.78rem;color:#4b4a3b;margin-top:.35rem}.thought{margin:1rem 0}.thought:first-of-type{margin-top:1.6rem}.question{border-inline-start:3px solid #966720;padding-inline-start:.85rem;font-size:1.1rem;font-weight:650}.share{margin-top:2rem;padding-block:1rem;border-top:1px solid #d6cbb0}label{display:block;font-size:.84rem}input{box-sizing:border-box;width:100%;font:inherit;font-size:.85rem;padding:.5rem;color:inherit;background:white;border:1px solid #958d79;border-radius:.3rem}</style></head><body><nav><a href="/ne/#morning-thought">\u2190 \u092C\u093F\u0939\u093E\u0928\u0915\u094B \u0935\u093F\u091A\u093E\u0930 \xB7 NepaliAiAgent</a></nav><main><article><p class="kicker">\u092C\u093F\u0939\u093E\u0928\u0915\u094B \u0935\u093F\u091A\u093E\u0930</p><h1>${title2}</h1><div class="byline"><time datetime="${when.toISOString()}">${speechDate.format(when)} \u0928\u0947\u092A\u093E\u0932 \u0938\u092E\u092F</time>${byline}${revised}</div>${illustration}${paragraphs}<p class="question">${question}</p></article><section aria-label="\u0938\u093E\u091D\u093E \u0917\u0930\u094D\u0928\u0941\u0939\u094B\u0938\u094D"><div class="share"><a href="${text(viaWhatsApp)}" rel="noopener noreferrer">WhatsApp \u092E\u093E \u0938\u093E\u091D\u093E \u0917\u0930\u094D\u0928\u0941\u0939\u094B\u0938\u094D</a><a href="${text(viaFacebook)}" rel="noopener noreferrer">Facebook \u092E\u093E \u0938\u093E\u091D\u093E \u0917\u0930\u094D\u0928\u0941\u0939\u094B\u0938\u094D</a></div><label for="post-link">\u092A\u094D\u0930\u0924\u093F\u0932\u093F\u092A\u093F \u0917\u0930\u094D\u0928 \u092F\u094B \u0935\u093F\u091A\u093E\u0930\u0915\u094B \u0932\u093F\u0919\u094D\u0915</label><input id="post-link" type="url" inputmode="url" value="${url}" readonly spellcheck="false"></section></main></body></html>`;
  return new Response(request.method === "HEAD" ? null : body, { headers: { ...headers, "cache-control": "public,max-age=60,s-maxage=180" } });
}
__name(onRequest6, "onRequest");

// api/[[path]].js
async function onRequest7(context2) {
  const incoming = new URL(context2.request.url);
  if (incoming.pathname !== "/api/health" && incoming.pathname !== "/api/agents/profiles") return new Response(JSON.stringify({ ok: false, error: "not found" }), { status: 404, headers: { "content-type": "application/json", "cache-control": "public,max-age=60" } });
  if (incoming.pathname === "/api/health") return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "cache-control": "public,max-age=300" } });
  const target = new URL(incoming.pathname + incoming.search, "https://agentnews.internal");
  const headers3 = new Headers(context2.request.headers);
  const request = new Request(target, { method: context2.request.method, headers: headers3, body: ["GET", "HEAD"].includes(context2.request.method) ? void 0 : context2.request.body, redirect: "manual" });
  return context2.env.BACKEND.fetch(request);
}
__name(onRequest7, "onRequest");

// sitemap.xml.js
var desks = ["national", "international", "tech", "market", "economy", "employment", "society", "education", "health", "environment", "tourism", "sports", "entertainment", "opinion"];
var escape = /* @__PURE__ */ __name((s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"), "escape");
async function onRequestGet(context2) {
  const actual = PUBLIC_ORIGIN;
  const key = new Request(actual + "/sitemap.xml?edition=abstract-v1"), hit = await caches.default.match(key);
  if (hit) return hit;
  let index = { items: [] };
  try {
    index = JSON.parse(await context2.env.PUBLIC_CACHE.get("public:index:v1") || '{"items":[]}');
  } catch {
  }
  const paths = ["", "install", "arena", "debate-court", "predictions", "literature", "abstract/", "fun", "cartoon", "methodology", ...desks.map((c) => "category/" + c), ...(index.items || []).slice(0, 240).map((s) => "story/read?id=" + encodeURIComponent(s.id))];
  let abstracts = [];
  try {
    abstracts = (JSON.parse(await context2.env.PUBLIC_CACHE.get("public:abstract-articles:v1") || '{"items":[]}').items || []).filter((x) => /^abstract_\d{8}_[12]$/.test(x.id)).map((x) => "abstract/read/?id=" + encodeURIComponent(x.id));
  } catch {
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ["ne", "en"].flatMap((lang) => [...paths, ...abstracts].map((p) => "<url><loc>" + escape(actual + "/" + lang + (p ? "/" + p : "")) + "</loc></url>")).join("") + "</urlset>";
  const response = new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public,max-age=3600,s-maxage=3600" } });
  context2.waitUntil(caches.default.put(key, response.clone()).catch(() => {
  }));
  return response;
}
__name(onRequestGet, "onRequestGet");

// research/index.js
var KEY = "public:research:nepal-futures:v1";
var escapeText = /* @__PURE__ */ __name((v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), "escapeText");
var hosts = ["nrb.org.np", "nsonepal.gov.np", "worldbank.org", "nea.org.np", "icimod.org", "npc.gov.np", "ntb.gov.np"];
function sourceUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password && hosts.some((h) => u.hostname === h || u.hostname.endsWith("." + h)) ? u.href : null;
  } catch {
    return null;
  }
}
__name(sourceUrl, "sourceUrl");
function paperBody(value) {
  const lines = value.replace(/\r\n/g, "\n").split("\n");
  const refs = new Set(lines.map((l) => l.match(/^\[((?:S\d+|W-[A-Z]+))\]\s+.+?\s+—\s+(https:\/\/\S+)$/u)).filter((m) => m && sourceUrl(m[2])).map((m) => m[1]));
  const inline = /* @__PURE__ */ __name((t) => escapeText(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\[(S\d+|W-[A-Z]+)\]/g, (full, id) => refs.has(id) ? '<a class="cite" href="#ref-' + id + '">' + full + "</a>" : full), "inline");
  let out = "", p = [], sub = 0, list = "";
  const flush = /* @__PURE__ */ __name(() => {
    if (p.length) {
      out += "<p>" + inline(p.join(" ")) + "</p>";
      p = [];
    }
  }, "flush");
  const close = /* @__PURE__ */ __name(() => {
    if (list) {
      out += "</" + list + ">";
      list = "";
    }
  }, "close");
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /^[-*_]{3,}$/.test(line)) {
      flush();
      close();
      continue;
    }
    if (/^# The Future of Nepal[,\s]/i.test(line) || /^\*\*Private working (draft|paper)/i.test(line)) continue;
    const heading = line.match(/^#{1,6}\s+(.+)$/), ref2 = line.match(/^\[(S\d+|W-[A-Z]+)\]\s+(.+?)\s+—\s+(https:\/\/\S+)$/u), bullet = line.match(/^(-|\*|\d+\.)\s+(.+)$/);
    if (heading) {
      flush();
      close();
      const tag = line.startsWith("###") ? "h3" : "h2";
      out += "<" + tag + ' id="section-' + ++sub + '">' + inline(heading[1]) + "</" + tag + ">";
      continue;
    }
    if (ref2 && sourceUrl(ref2[3])) {
      flush();
      close();
      out += '<p class="reference" id="ref-' + ref2[1] + '">[' + ref2[1] + '] <a href="' + escapeText(sourceUrl(ref2[3])) + '" rel="noopener noreferrer">' + escapeText(ref2[2]) + "</a></p>";
      continue;
    }
    if (bullet) {
      flush();
      const tag = /\d/.test(bullet[1]) ? "ol" : "ul";
      if (tag !== list) {
        close();
        list = tag;
        out += "<" + tag + ">";
      }
      out += "<li>" + inline(bullet[2]) + "</li>";
      continue;
    }
    close();
    p.push(line);
  }
  flush();
  close();
  return out;
}
__name(paperBody, "paperBody");
var headers2 = { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'", "referrer-policy": "strict-origin-when-cross-origin" };
async function onRequest8({ request, env: env2 }) {
  if (!["GET", "HEAD"].includes(request.method)) return new Response("Method not allowed", { status: 405, headers: { allow: "GET, HEAD" } });
  let s;
  try {
    s = JSON.parse(await env2.PUBLIC_CACHE.get(KEY) || "null");
  } catch {
    return new Response("Research temporarily unavailable", { status: 503, headers: headers2 });
  }
  if (!s || s.status !== "published" || typeof s.title !== "string" || typeof s.paper !== "string" || !Number.isFinite(s.published_at) || s.paper.length > 75e4) return new Response("No research paper has been published yet.", { status: 404, headers: { ...headers2, "cache-control": "no-store", "x-robots-tag": "noindex" } });
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kathmandu" }).format(new Date(s.published_at * 1e3));
  const title2 = escapeText(s.title), desc = escapeText(String(s.description || "A NepaliAiAgent research working paper.").slice(0, 200));
  const body = request.method === "HEAD" ? null : `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title2} | NepaliAiAgent Research</title><meta name="description" content="${desc}"><link rel="canonical" href="https://nepaliaiagent.pages.dev/research/"><style>html{background:#faf7ef;color:#1e2022;font:18px/1.67 Georgia,serif}body{margin:0}a{color:#104e46}nav,main,footer{max-width:47rem;margin:auto;padding:1rem 1.2rem}nav,footer{font:1rem/1.75 system-ui,sans-serif}nav{border-bottom:1px solid #cec8b6;display:flex;justify-content:space-between;gap:1rem}h1{font-size:clamp(2.6rem,8vw,4.4rem);line-height:1.06;letter-spacing:-.04em;margin:.4em 0}.tag,.byline{font:.82rem/1.6 system-ui,sans-serif;color:#444b43}.tag{font-weight:700;letter-spacing:.09em;text-transform:uppercase}header{border-bottom:1px solid #cec8b6;padding-bottom:1.6rem;margin-bottom:2rem}h2,h3{line-height:1.22;margin:1.6em 0 .5em}h2{font-size:1.65rem}h3{font-size:1.25rem}.reference,.cite,small{font: .9rem/1.65 system-ui,sans-serif}a:focus-visible{outline:3px solid #ab570d}footer{border-top:1px solid #cec8b6}</style></head><body><nav aria-label="Site"><a href="/en/">NepaliAiAgent</a><a href="/ne/">\u0928\u0947\u092A\u093E\u0932\u0940 \u0938\u092E\u093E\u091A\u093E\u0930</a></nav><main><article><header><div class="tag">Research \xB7 Working paper</div><h1>${title2}</h1><div class="byline">Published ${escapeText(date)} Nepal time \xB7 AI-assisted \xB7 Not peer reviewed</div></header>${paperBody(s.paper)}</article></main><footer>Research \xB7 NepaliAiAgent</footer></body></html>`;
  return new Response(body, { headers: { ...headers2, "cache-control": "public, max-age=60, s-maxage=300" } });
}
__name(onRequest8, "onRequest");

// ../.wrangler/tmp/pages-cQ9QAc/functionsRoutes-0.5053795152806035.mjs
var routes = [
  {
    routePath: "/en/abstract/read",
    mountPath: "/en/abstract",
    method: "",
    middlewares: [],
    modules: [onRequest]
  },
  {
    routePath: "/en/story/read",
    mountPath: "/en/story",
    method: "",
    middlewares: [],
    modules: [onRequest2]
  },
  {
    routePath: "/ne/abstract/read",
    mountPath: "/ne/abstract",
    method: "",
    middlewares: [],
    modules: [onRequest3]
  },
  {
    routePath: "/ne/story/read",
    mountPath: "/ne/story",
    method: "",
    middlewares: [],
    modules: [onRequest4]
  },
  {
    routePath: "/en/story/:alias",
    mountPath: "/en/story",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/ne/story/:alias",
    mountPath: "/ne/story",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/api/public/:path*",
    mountPath: "/api/public",
    method: "",
    middlewares: [],
    modules: [onRequest5]
  },
  {
    routePath: "/e/:id",
    mountPath: "/e",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/f/:id",
    mountPath: "/f",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/l/:id",
    mountPath: "/l",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/n/:id",
    mountPath: "/n",
    method: "",
    middlewares: [],
    modules: [onArticleAlias]
  },
  {
    routePath: "/thought/:date",
    mountPath: "/thought",
    method: "",
    middlewares: [],
    modules: [onRequest6]
  },
  {
    routePath: "/api/:path*",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest7]
  },
  {
    routePath: "/sitemap.xml",
    mountPath: "/",
    method: "GET",
    middlewares: [],
    modules: [onRequestGet]
  },
  {
    routePath: "/research",
    mountPath: "/research",
    method: "",
    middlewares: [],
    modules: [onRequest8]
  }
];

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count3 = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count3--;
          if (count3 === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count3++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count3)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse2(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse2, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse2(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../../.npm/_npx/c943b712072b77c4/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env2, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context2 = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env: env2,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context2);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error3) {
      if (isFailOpen) {
        const response = await env2["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error3;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};

------formdata-undici-064534117285--
