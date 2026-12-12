const SKILL_DIRECT_URLS = [
  { match: ['kubernetes', 'k8s'], url: 'https://kubernetes.io/docs/concepts/overview/' },
  { match: ['docker', 'container'], url: 'https://docs.docker.com/get-started/' },
  { match: ['redis'], url: 'https://redis.io/docs/latest/develop/use/patterns/' },
  { match: ['postgresql', 'postgres'], url: 'https://www.postgresql.org/docs/current/indexes.html' },
  { match: ['mysql'], url: 'https://dev.mysql.com/doc/refman/8.0/en/optimization-indexes.html' },
  { match: ['mongodb', 'mongo'], url: 'https://www.mongodb.com/docs/manual/indexes/' },
  { match: ['sql', 'dbms'], url: 'https://www.postgresql.org/docs/current/sql.html' },
  { match: ['fastapi'], url: 'https://fastapi.tiangolo.com/tutorial/' },
  { match: ['django'], url: 'https://docs.djangoproject.com/en/stable/' },
  { match: ['flask'], url: 'https://flask.palletsprojects.com/en/stable/' },
  { match: ['sqlalchemy'], url: 'https://docs.sqlalchemy.org/en/20/orm/quickstart.html' },
  { match: ['pytest', 'unit test', 'testing', 'jest', 'vitest'], url: 'https://docs.pytest.org/en/stable/getting-started.html' },
  { match: ['celery'], url: 'https://docs.celeryq.dev/en/stable/getting-started/introduction.html' },
  { match: ['kafka'], url: 'https://kafka.apache.org/documentation/#gettingStarted' },
  { match: ['rabbitmq'], url: 'https://www.rabbitmq.com/tutorials' },
  { match: ['graphql'], url: 'https://graphql.org/learn/' },
  { match: ['rest', 'api'], url: 'https://restfulapi.net/' },
  { match: ['jwt', 'oauth'], url: 'https://jwt.io/introduction' },
  { match: ['microservice'], url: 'https://microservices.io/patterns/index.html' },
  { match: ['system design', 'sharding', 'scalability', 'architecture'], url: 'https://github.com/donnemartin/system-design-primer' },
  { match: ['ci/cd', 'github actions', 'jenkins'], url: 'https://docs.github.com/en/actions/learn-github-actions/understanding-github-actions' },
  { match: ['aws', 'cloud'], url: 'https://docs.aws.amazon.com/' },
  { match: ['gcp', 'google cloud'], url: 'https://cloud.google.com/docs' },
  { match: ['next.js', 'nextjs'], url: 'https://nextjs.org/docs' },
  { match: ['react'], url: 'https://react.dev/learn' },
  { match: ['typescript'], url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
  { match: ['javascript'], url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
  { match: ['html', 'css'], url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  { match: ['node.js', 'nodejs'], url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs' },
  { match: ['tailwind'], url: 'https://tailwindcss.com/docs' },
  { match: ['pytorch'], url: 'https://pytorch.org/tutorials/' },
  { match: ['tensorflow'], url: 'https://www.tensorflow.org/tutorials' },
  { match: ['scikit'], url: 'https://scikit-learn.org/stable/user_guide.html' },
  { match: ['pandas'], url: 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/' },
  { match: ['numpy'], url: 'https://numpy.org/doc/stable/user/absolute_beginners.html' },
  { match: ['llm', 'genai', 'rag', 'gemini', 'openai'], url: 'https://ai.google.dev/gemini-api/docs' },
  { match: ['distributed tracing', 'opentelemetry', 'observability'], url: 'https://opentelemetry.io/docs/concepts/observability-primer/' },
  { match: ['leetcode', 'sliding window', 'hashmap', 'trees', 'graphs', 'dynamic programming'], url: 'https://leetcode.com/problemset/' },
  { match: ['data structures', 'dsa', 'algorithms'], url: 'https://neetcode.io/roadmap' },
  { match: ['asyncio', 'concurrency'], url: 'https://docs.python.org/3/library/asyncio.html' },
  { match: ['python'], url: 'https://docs.python.org/3/tutorial/' },
  { match: ['java', 'spring'], url: 'https://spring.io/guides' },
  { match: ['golang', 'go'], url: 'https://go.dev/doc/tutorial/getting-started' },
  { match: ['linux', 'ubuntu'], url: 'https://ubuntu.com/tutorials/command-line-for-beginners' },
  { match: ['git'], url: 'https://git-scm.com/doc' },
  { match: ['openapi', 'swagger'], url: 'https://swagger.io/docs/specification/v3_0/about/' },
  { match: ['clean code', 'design pattern'], url: 'https://refactoring.guru/design-patterns' },
];

const LEETCODE_SLUGS = {
  'two sum': 'two-sum',
  '3sum': '3sum',
  'longest substring without repeating characters': 'longest-substring-without-repeating-characters',
  'lru cache': 'lru-cache',
  'course schedule': 'course-schedule',
  'course schedule ii': 'course-schedule-ii',
  'clone graph': 'clone-graph',
  'binary tree level order traversal': 'binary-tree-level-order-traversal',
  'merge k sorted lists': 'merge-k-sorted-lists',
  'top k frequent elements': 'top-k-frequent-elements',
  'task scheduler': 'task-scheduler',
  'serialize and deserialize binary tree': 'serialize-and-deserialize-binary-tree',
  'lowest common ancestor': 'lowest-common-ancestor-of-a-binary-tree',
  'implement trie': 'implement-trie-prefix-tree',
  'search suggestions system': 'search-suggestions-system',
  'coin change': 'coin-change',
  'word break': 'word-break',
  'climbing stairs': 'climbing-stairs',
  'subarray sum equals k': 'subarray-sum-equals-k',
  'rotate image': 'rotate-image',
  'product of array except self': 'product-of-array-except-self',
  'random pick with weight': 'random-pick-with-weight',
  'find median from data stream': 'find-median-from-data-stream',
  'number of islands': 'number-of-islands',
  'word ladder': 'word-ladder',
  'valid parentheses': 'valid-parentheses',
  'trapping rain water': 'trapping-rain-water',
  'maximum subarray': 'maximum-subarray',
  'merge intervals': 'merge-intervals',
};

const TOPIC_CONCEPT_URLS = [
  { match: ['sliding window', 'hashmap'], url: 'https://www.geeksforgeeks.org/window-sliding-technique/' },
  { match: ['topological sort', 'graph', 'tree'], url: 'https://www.geeksforgeeks.org/topological-sorting/' },
  { match: ['heap', 'priority queue'], url: 'https://www.geeksforgeeks.org/heap-data-structure/' },
  { match: ['trie', 'autocomplete'], url: 'https://www.geeksforgeeks.org/trie-insert-and-search/' },
  { match: ['dynamic programming', 'memoization'], url: 'https://www.geeksforgeeks.org/dynamic-programming/' },
  { match: ['prefix sum', 'matrix', 'array'], url: 'https://www.geeksforgeeks.org/prefix-sum-array-implementation-applications-competitive-programming/' },
  { match: ['probability', 'reservoir', 'sampling'], url: 'https://www.geeksforgeeks.org/reservoir-sampling/' },
  { match: ['dbms', 'indexing', 'query plan', 'b-tree', 'sql'], url: 'https://www.postgresql.org/docs/current/indexes.html' },
  { match: ['concurrency', 'gil', 'thread', 'os ', 'memory'], url: 'https://www.geeksforgeeks.org/operating-systems/' },
  { match: ['event loop', 'browser', 'rendering', 'cors'], url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop' },
  { match: ['networking', 'http', 'tcp', 'cdn'], url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
  { match: ['caching', 'redis'], url: 'https://redis.io/docs/latest/develop/use/patterns/' },
  { match: ['rate limit'], url: 'https://redis.io/glossary/rate-limiting/' },
  { match: ['sharding', 'replication', 'partition'], url: 'https://github.com/donnemartin/system-design-primer#sharding' },
  { match: ['inference', 'ml', 'feature'], url: 'https://scikit-learn.org/stable/user_guide.html' },
];

const VALID_ROADMAP_SLUGS = new Set([
  'backend',
  'frontend',
  'full-stack',
  'python',
  'devops',
  'docker',
  'kubernetes',
  'sql',
  'system-design',
  'javascript',
  'typescript',
  'react',
  'nodejs',
  'java',
  'golang',
  'cpp',
  'ai-data-scientist',
]);

const COMPANY_PORTAL_URLS = [
  { match: ['razorpay'], url: 'https://razorpay.com/jobs/' },
  { match: ['zerodha'], url: 'https://zerodha.com/careers/' },
  { match: ['cred'], url: 'https://careers.cred.club/' },
  { match: ['phonepe'], url: 'https://www.phonepe.com/careers/' },
  { match: ['groww'], url: 'https://groww.in/careers' },
  { match: ['juspay'], url: 'https://juspay.io/careers' },
  { match: ['stripe'], url: 'https://stripe.com/jobs' },
  { match: ['swiggy'], url: 'https://careers.swiggy.com/' },
  { match: ['zomato'], url: 'https://www.zomato.com/careers' },
  { match: ['flipkart'], url: 'https://www.flipkartcareers.com/' },
  { match: ['meesho'], url: 'https://www.meesho.io/jobs' },
  { match: ['zepto'], url: 'https://www.zeptonow.com/careers' },
  { match: ['postman'], url: 'https://www.postman.com/company/careers/' },
  { match: ['browserstack'], url: 'https://www.browserstack.com/careers' },
  { match: ['atlassian'], url: 'https://www.atlassian.com/company/careers' },
  { match: ['zoho'], url: 'https://www.zoho.com/careers/' },
  { match: ['freshworks'], url: 'https://www.freshworks.com/company/careers/' },
  { match: ['chargebee'], url: 'https://www.chargebee.com/careers/' },
  { match: ['vercel'], url: 'https://vercel.com/careers' },
  { match: ['hashicorp'], url: 'https://www.hashicorp.com/careers' },
  { match: ['datadog'], url: 'https://careers.datadoghq.com/' },
  { match: ['confluent'], url: 'https://careers.confluent.io/' },
  { match: ['fractal'], url: 'https://fractal.ai/careers/' },
  { match: ['tiger analytics'], url: 'https://www.tigeranalytics.com/careers/' },
  { match: ['nvidia'], url: 'https://www.nvidia.com/en-us/about-nvidia/careers/' },
  { match: ['databricks'], url: 'https://www.databricks.com/company/careers' },
  { match: ['google'], url: 'https://www.google.com/about/careers/applications/' },
  { match: ['microsoft'], url: 'https://careers.microsoft.com/' },
  { match: ['amazon'], url: 'https://www.amazon.jobs/' },
  { match: ['adobe'], url: 'https://careers.adobe.com/' },
  { match: ['ibm'], url: 'https://www.ibm.com/careers' },
  { match: ['oracle'], url: 'https://careers.oracle.com/' },
  { match: ['accenture'], url: 'https://www.accenture.com/in-en/careers' },
  { match: ['wipro'], url: 'https://careers.wipro.com/' },
  { match: ['cognizant'], url: 'https://careers.cognizant.com/' },
  { match: ['infosys'], url: 'https://www.infosys.com/careers/' },
  { match: ['tcs'], url: 'https://www.tcs.com/careers' },
];

export function getCompanyPortalUrl(companyName = '') {
  const lower = companyName.toLowerCase();
  for (const entry of COMPANY_PORTAL_URLS) {
    if (entry.match.some((kw) => lower.includes(kw))) {
      return entry.url;
    }
  }
  return null;
}

export function isTrustedResourceUrl(url = '') {
  if (!url || !url.startsWith('http')) return false;
  if (url.includes('roadmap.sh/')) {
    const slug = url.split('roadmap.sh/')[1]?.split(/[?#]/)[0]?.replace(/\/$/, '') || '';
    return VALID_ROADMAP_SLUGS.has(slug);
  }
  return true;
}

export function getSkillDirectUrl(skillName = '') {
  const lower = skillName.toLowerCase();
  for (const entry of SKILL_DIRECT_URLS) {
    if (entry.match.some((kw) => lower.includes(kw))) {
      return entry.url;
    }
  }
  const slug = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (VALID_ROADMAP_SLUGS.has(slug)) {
    return `https://roadmap.sh/${slug}`;
  }
  return `https://www.geeksforgeeks.org/?s=${encodeURIComponent(skillName.trim() || 'backend development')}`;
}

export function resolvePlanTaskAction(taskText = '') {
  const lower = taskText.toLowerCase();
  if (lower.includes('/assessment') || lower.includes('aptitude') || lower.includes('round-1')) {
    return { type: 'route', path: '/assessment', label: 'Start Test' };
  }
  if (lower.includes('/mock-interview') || lower.includes('mock interview')) {
    return { type: 'route', path: '/mock-interview', label: 'Start Interview' };
  }
  if (lower.includes('skill tracker') || lower.includes('mini-task')) {
    return { type: 'tab', tab: 'skills', label: 'Open Skills' };
  }
  if (lower.includes('xyz') || lower.includes('bullet rewrite')) {
    return { type: 'dashboardTab', tab: 'optimizer', label: 'Open XYZ Tool' };
  }
  if (lower.includes('referral') || lower.includes('alumni') || lower.includes('pitch')) {
    return { type: 'dashboardTab', tab: 'optimizer', label: 'Cold Outreach' };
  }
  if (lower.includes('official portal') || lower.includes('razorpay') || lower.includes('swiggy') || lower.includes('postman') || lower.includes('tcs')) {
    return { type: 'dashboardTab', tab: 'companies', label: 'Company Portals' };
  }
  return { type: 'api', label: 'AI Guide' };
}

export function getTopicConceptUrl(tabId, topicTitle = '') {
  const lower = topicTitle.toLowerCase();
  for (const entry of TOPIC_CONCEPT_URLS) {
    if (entry.match.some((kw) => lower.includes(kw))) {
      return entry.url;
    }
  }
  if (tabId === 'dsa') return 'https://neetcode.io/roadmap';
  if (tabId === 'sd') return 'https://github.com/donnemartin/system-design-primer';
  return 'https://www.geeksforgeeks.org/operating-systems/';
}

const SUBTOPIC_CATALOG = [
  {
    match: ['hashmap', 'hash map', 'hashing', 'hash table'],
    label: 'HashMaps',
    conceptUrl: 'https://www.geeksforgeeks.org/hashing-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/hash-table/',
  },
  {
    match: ['sets', 'hashset', 'set '],
    label: 'Sets',
    conceptUrl: 'https://www.geeksforgeeks.org/set-in-python/',
    leetcodeUrl: 'https://leetcode.com/tag/hash-table/',
  },
  {
    match: ['sliding window'],
    label: 'Sliding Window',
    conceptUrl: 'https://www.geeksforgeeks.org/window-sliding-technique/',
    leetcodeUrl: 'https://leetcode.com/tag/sliding-window/',
  },
  {
    match: ['two pointer'],
    label: 'Two Pointers',
    conceptUrl: 'https://www.geeksforgeeks.org/two-pointers-technique/',
    leetcodeUrl: 'https://leetcode.com/tag/two-pointers/',
  },
  {
    match: ['trees', 'binary tree', 'tree'],
    label: 'Trees',
    conceptUrl: 'https://www.geeksforgeeks.org/binary-tree-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/tree/',
  },
  {
    match: ['graphs', 'graph'],
    label: 'Graphs',
    conceptUrl: 'https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/',
    leetcodeUrl: 'https://leetcode.com/tag/graph/',
  },
  {
    match: ['topological'],
    label: 'Topological Sort',
    conceptUrl: 'https://www.geeksforgeeks.org/topological-sorting/',
    leetcodeUrl: 'https://leetcode.com/tag/topological-sort/',
  },
  {
    match: ['heap'],
    label: 'Heaps',
    conceptUrl: 'https://www.geeksforgeeks.org/heap-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/heap-priority-queue/',
  },
  {
    match: ['priority queue'],
    label: 'Priority Queues',
    conceptUrl: 'https://www.geeksforgeeks.org/priority-queue-set-1-introduction/',
    leetcodeUrl: 'https://leetcode.com/tag/heap-priority-queue/',
  },
  {
    match: ['trie'],
    label: 'Tries',
    conceptUrl: 'https://www.geeksforgeeks.org/trie-insert-and-search/',
    leetcodeUrl: 'https://leetcode.com/tag/trie/',
  },
  {
    match: ['autocomplete'],
    label: 'Autocomplete Search',
    conceptUrl: 'https://www.geeksforgeeks.org/auto-complete-feature-using-trie/',
    leetcodeUrl: 'https://leetcode.com/problems/search-suggestions-system/',
  },
  {
    match: ['strings', 'string'],
    label: 'Strings',
    conceptUrl: 'https://www.geeksforgeeks.org/string-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/string/',
  },
  {
    match: ['dynamic programming', 'dp'],
    label: 'Dynamic Programming',
    conceptUrl: 'https://www.geeksforgeeks.org/dynamic-programming/',
    leetcodeUrl: 'https://leetcode.com/tag/dynamic-programming/',
  },
  {
    match: ['memoization'],
    label: 'Memoization',
    conceptUrl: 'https://www.geeksforgeeks.org/memoization-1d-2d-and-3d/',
    leetcodeUrl: 'https://leetcode.com/tag/memoization/',
  },
  {
    match: ['stack'],
    label: 'Stacks',
    conceptUrl: 'https://www.geeksforgeeks.org/stack-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/stack/',
  },
  {
    match: ['linked list'],
    label: 'Linked Lists',
    conceptUrl: 'https://www.geeksforgeeks.org/linked-list-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/linked-list/',
  },
  {
    match: ['binary search'],
    label: 'Binary Search',
    conceptUrl: 'https://www.geeksforgeeks.org/binary-search/',
    leetcodeUrl: 'https://leetcode.com/tag/binary-search/',
  },
  {
    match: ['backtracking'],
    label: 'Backtracking',
    conceptUrl: 'https://www.geeksforgeeks.org/backtracking-algorithms/',
    leetcodeUrl: 'https://leetcode.com/tag/backtracking/',
  },
  {
    match: ['prefix sum'],
    label: 'Prefix Sums',
    conceptUrl: 'https://www.geeksforgeeks.org/prefix-sum-array-implementation-applications-competitive-programming/',
    leetcodeUrl: 'https://leetcode.com/tag/prefix-sum/',
  },
  {
    match: ['matrices', 'matrix'],
    label: 'Matrices',
    conceptUrl: 'https://www.geeksforgeeks.org/matrix/',
    leetcodeUrl: 'https://leetcode.com/tag/matrix/',
  },
  {
    match: ['arrays', 'array'],
    label: 'Arrays',
    conceptUrl: 'https://www.geeksforgeeks.org/array-data-structure/',
    leetcodeUrl: 'https://leetcode.com/tag/array/',
  },
  {
    match: ['reservoir', 'sampling'],
    label: 'Reservoir Sampling',
    conceptUrl: 'https://www.geeksforgeeks.org/reservoir-sampling/',
    leetcodeUrl: 'https://leetcode.com/tag/reservoir-sampling/',
  },
  {
    match: ['probability'],
    label: 'Probability',
    conceptUrl: 'https://www.geeksforgeeks.org/probability-in-maths/',
    leetcodeUrl: 'https://leetcode.com/tag/math/',
  },
  {
    match: ['dbms', 'indexing', 'index'],
    label: 'DBMS Indexing',
    conceptUrl: 'https://www.postgresql.org/docs/current/indexes.html',
    leetcodeUrl: 'https://leetcode.com/problemset/database/',
  },
  {
    match: ['query plan', 'sql', 'transactions', 'normalization'],
    label: 'SQL & Query Plans',
    conceptUrl: 'https://www.postgresql.org/docs/current/using-explain.html',
    leetcodeUrl: 'https://leetcode.com/problemset/database/',
  },
  {
    match: ['concurrency', 'thread', 'os '],
    label: 'OS Concurrency & Threads',
    conceptUrl: 'https://www.geeksforgeeks.org/operating-systems/',
    leetcodeUrl: 'https://leetcode.com/problemset/concurrency/',
  },
  {
    match: ['gil', 'asyncio'],
    label: 'Python GIL & Asyncio',
    conceptUrl: 'https://docs.python.org/3/library/asyncio.html',
    leetcodeUrl: 'https://leetcode.com/problemset/concurrency/',
  },
  {
    match: ['event loop'],
    label: 'Browser Event Loop',
    conceptUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Event_loop',
    leetcodeUrl: 'https://leetcode.com/problemset/javascript/',
  },
  {
    match: ['networking', 'http', 'tcp', 'cdn'],
    label: 'HTTP & Networking',
    conceptUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview',
    leetcodeUrl: 'https://leetcode.com/tag/design/',
  },
  {
    match: ['caching', 'redis'],
    label: 'Distributed Caching',
    conceptUrl: 'https://redis.io/docs/latest/develop/use/patterns/',
    leetcodeUrl: 'https://leetcode.com/problems/lru-cache/',
  },
  {
    match: ['rate limit'],
    label: 'API Rate Limiting',
    conceptUrl: 'https://redis.io/glossary/rate-limiting/',
    leetcodeUrl: 'https://leetcode.com/problems/design-hit-counter/',
  },
  {
    match: ['sharding', 'partition'],
    label: 'Database Sharding',
    conceptUrl: 'https://github.com/donnemartin/system-design-primer#sharding',
    leetcodeUrl: 'https://leetcode.com/tag/design/',
  },
  {
    match: ['replication'],
    label: 'Replication',
    conceptUrl: 'https://github.com/donnemartin/system-design-primer#replication',
    leetcodeUrl: 'https://leetcode.com/tag/design/',
  },
];

export function getTopicSubLinks(tabId, topicTitle = '', practiceTargets = []) {
  const lower = ` ${topicTitle.toLowerCase()} `;
  const matched = [];
  const seenLabels = new Set();

  for (const entry of SUBTOPIC_CATALOG) {
    if (entry.match.some((kw) => lower.includes(kw)) && !seenLabels.has(entry.label)) {
      seenLabels.add(entry.label);
      matched.push({
        label: entry.label,
        conceptUrl: entry.conceptUrl,
        leetcodeUrl: entry.leetcodeUrl,
      });
    }
  }

  if (matched.length > 0) {
    return matched;
  }

  return [
    {
      label: topicTitle || 'Core Concept',
      conceptUrl: getTopicConceptUrl(tabId, topicTitle),
      leetcodeUrl: getTopicLeetCodeUrl(tabId, topicTitle, practiceTargets),
    },
  ];
}

export function getTopicLeetCodeUrl(tabId, topicTitle = '', practiceTargets = []) {
  const lower = topicTitle.toLowerCase();

  // If topic explicitly maps to a LeetCode tag or curated category
  if (lower.includes('sliding window')) return 'https://leetcode.com/tag/sliding-window/';
  if (lower.includes('hashmap') || lower.includes('hash')) return 'https://leetcode.com/tag/hash-table/';
  if (lower.includes('topological') || lower.includes('graph')) return 'https://leetcode.com/tag/graph/';
  if (lower.includes('tree')) return 'https://leetcode.com/tag/tree/';
  if (lower.includes('heap') || lower.includes('priority queue')) return 'https://leetcode.com/tag/heap-priority-queue/';
  if (lower.includes('trie')) return 'https://leetcode.com/tag/trie/';
  if (lower.includes('dynamic programming') || lower.includes('dp')) return 'https://leetcode.com/tag/dynamic-programming/';
  if (lower.includes('prefix sum') || lower.includes('matrix') || lower.includes('array')) return 'https://leetcode.com/tag/array/';
  if (lower.includes('dbms') || lower.includes('sql') || lower.includes('index')) return 'https://leetcode.com/problemset/database/';
  if (lower.includes('concurrency') || lower.includes('thread') || lower.includes('gil')) return 'https://leetcode.com/problemset/concurrency/';
  if (lower.includes('caching') || lower.includes('redis')) return 'https://leetcode.com/problems/lru-cache/';
  if (lower.includes('rate limit')) return 'https://leetcode.com/problems/design-hit-counter/';
  if (lower.includes('sharding') || lower.includes('design')) return 'https://leetcode.com/tag/design/';

  // Fallback to first practice target LeetCode link when in DSA tab
  if (tabId === 'dsa' && practiceTargets?.length > 0) {
    return getPracticeTargetUrl('dsa', practiceTargets[0]);
  }
  return `https://leetcode.com/problemset/?search=${encodeURIComponent(topicTitle)}`;
}

export function getPracticeTargetUrl(tabId, targetText = '') {
  const trimmed = targetText.trim();
  const lower = trimmed.toLowerCase();

  if (tabId === 'dsa') {
    if (LEETCODE_SLUGS[lower]) {
      return `https://leetcode.com/problems/${LEETCODE_SLUGS[lower]}/`;
    }
    for (const [name, slug] of Object.entries(LEETCODE_SLUGS)) {
      if (lower.includes(name)) {
        return `https://leetcode.com/problems/${slug}/`;
      }
    }
    return `https://leetcode.com/problemset/?search=${encodeURIComponent(trimmed)}`;
  }

  // Core CS & System Design: match direct official/concept doc first
  const skillHit = getSkillDirectUrl(trimmed);
  if (!skillHit.startsWith('https://roadmap.sh/')) {
    return skillHit;
  }
  for (const entry of TOPIC_CONCEPT_URLS) {
    if (entry.match.some((kw) => lower.includes(kw))) {
      return entry.url;
    }
  }
  return tabId === 'sd'
    ? 'https://github.com/donnemartin/system-design-primer'
    : 'https://www.geeksforgeeks.org/dbms/';
}
