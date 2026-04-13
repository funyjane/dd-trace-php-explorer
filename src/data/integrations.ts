export type Category =
  | "web-framework"
  | "http-client"
  | "database"
  | "message-queue"
  | "other";

export interface IntegrationInfo {
  id: string;
  name: string;
  category: Category;
  description: string;
  triggerClass?: string;
  triggerMethod?: string;
  triggerFunction?: string;
  configVar: string;
  spansCreated: string[];
  sourceFile: string;
}

export const integrations: IntegrationInfo[] = [
  // ── Web Frameworks ──────────────────────────────────────────────────
  {
    id: "laravel",
    name: "Laravel",
    category: "web-framework",
    description:
      "Traces Laravel HTTP requests, route dispatching, views, and events. Captures middleware execution and Artisan commands.",
    triggerClass: "Illuminate\\Foundation\\Application",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_LARAVEL_ENABLED",
    spansCreated: [
      "laravel.request",
      "laravel.action",
      "laravel.view",
      "laravel.event.handle",
      "laravel.provider.load",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Laravel/LaravelIntegration.php",
  },
  {
    id: "symfony",
    name: "Symfony",
    category: "web-framework",
    description:
      "Traces Symfony HTTP kernel request handling, controller dispatching, template rendering, and console commands.",
    triggerClass: "Symfony\\Component\\HttpKernel\\Kernel",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_SYMFONY_ENABLED",
    spansCreated: [
      "symfony.httpkernel.kernel.handle",
      "symfony.httpkernel.kernel.boot",
      "symfony.kernel.handle",
      "symfony.kernel.terminate",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Symfony/SymfonyIntegration.php",
  },
  {
    id: "cakephp",
    name: "CakePHP",
    category: "web-framework",
    description:
      "Traces CakePHP request dispatching, controller actions, and view rendering across both CakePHP 2.x and 3.x+.",
    triggerClass: "Cake\\Http\\Server",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_CAKEPHP_ENABLED",
    spansCreated: [
      "cakephp.request",
      "cakephp.controller.action",
      "cakephp.view",
    ],
    sourceFile:
      "src/DDTrace/Integrations/CakePHP/CakePHPIntegration.php",
  },
  {
    id: "slim",
    name: "Slim",
    category: "web-framework",
    description:
      "Traces Slim micro-framework HTTP request handling and route dispatching.",
    triggerClass: "Slim\\App",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_SLIM_ENABLED",
    spansCreated: ["slim.request", "slim.route"],
    sourceFile: "src/DDTrace/Integrations/Slim/SlimIntegration.php",
  },
  {
    id: "lumen",
    name: "Lumen",
    category: "web-framework",
    description:
      "Traces Laravel Lumen micro-framework requests, route dispatching, and middleware pipeline execution.",
    triggerClass: "Laravel\\Lumen\\Application",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_LUMEN_ENABLED",
    spansCreated: ["lumen.request", "lumen.route.action"],
    sourceFile:
      "src/DDTrace/Integrations/Lumen/LumenIntegration.php",
  },
  {
    id: "wordpress",
    name: "WordPress",
    category: "web-framework",
    description:
      "Traces WordPress core request lifecycle including template loading, plugin/theme initialization, and WP_Query execution.",
    triggerFunction: "wp_check_php_mysql_versions",
    configVar: "DD_TRACE_WORDPRESS_ENABLED",
    spansCreated: [
      "wordpress.request",
      "wordpress.plugin.load",
      "wordpress.template.render",
    ],
    sourceFile:
      "src/DDTrace/Integrations/WordPress/WordPressIntegration.php",
  },
  {
    id: "drupal",
    name: "Drupal",
    category: "web-framework",
    description:
      "Traces Drupal kernel boot, request handling, and module hook invocations.",
    triggerClass: "Drupal\\Core\\DrupalKernel",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_DRUPAL_ENABLED",
    spansCreated: [
      "drupal.request",
      "drupal.kernel.handle",
      "drupal.module.hook",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Drupal/DrupalIntegration.php",
  },
  {
    id: "magento",
    name: "Magento",
    category: "web-framework",
    description:
      "Traces Magento 2 application bootstrap, front-controller dispatching, and plugin interceptor execution.",
    triggerClass: "Magento\\Framework\\App\\Bootstrap",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_MAGENTO_ENABLED",
    spansCreated: ["magento.request", "magento.action"],
    sourceFile:
      "src/DDTrace/Integrations/Magento/MagentoIntegration.php",
  },
  {
    id: "yii",
    name: "Yii",
    category: "web-framework",
    description:
      "Traces Yii2 application request handling, controller actions, and view rendering.",
    triggerClass: "yii\\di\\Container",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_YII_ENABLED",
    spansCreated: ["yii.request", "yii.controller.action", "yii.view"],
    sourceFile: "src/DDTrace/Integrations/Yii/YiiIntegration.php",
  },
  {
    id: "nette",
    name: "Nette",
    category: "web-framework",
    description:
      "Traces Nette framework application lifecycle, presenter actions, and template rendering.",
    triggerClass: "Nette\\Configurator",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_NETTE_ENABLED",
    spansCreated: [
      "nette.application.run",
      "nette.presenter.action",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Nette/NetteIntegration.php",
  },
  {
    id: "laminas",
    name: "Laminas",
    category: "web-framework",
    description:
      "Traces Laminas MVC application bootstrap, routing, and controller dispatch.",
    triggerClass: "Laminas\\Mvc\\Application",
    triggerMethod: "init",
    configVar: "DD_TRACE_LAMINAS_ENABLED",
    spansCreated: [
      "laminas.request",
      "laminas.controller.dispatch",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Laminas/LaminasIntegration.php",
  },
  {
    id: "codeigniter",
    name: "CodeIgniter",
    category: "web-framework",
    description:
      "Traces CodeIgniter 2.x routing and controller execution.",
    triggerClass: "CI_Router",
    triggerMethod: "_set_routing",
    configVar: "DD_TRACE_CODEIGNITER_ENABLED",
    spansCreated: [
      "codeigniter.request",
      "codeigniter.controller",
    ],
    sourceFile:
      "src/DDTrace/Integrations/CodeIgniter/V2/CodeIgniterIntegration.php",
  },
  {
    id: "zendframework",
    name: "Zend Framework",
    category: "web-framework",
    description:
      "Traces legacy Zend Framework 1.x controller dispatching and plugin broker hooks.",
    triggerClass: "Zend_Controller_Plugin_Broker",
    triggerMethod: "preDispatch",
    configVar: "DD_TRACE_ZENDFRAMEWORK_ENABLED",
    spansCreated: [
      "zendframework.request",
      "zendframework.controller",
    ],
    sourceFile:
      "src/DDTrace/Integrations/ZendFramework/ZendFrameworkIntegration.php",
  },
  {
    id: "frankenphp",
    name: "FrankenPHP",
    category: "web-framework",
    description:
      "Traces FrankenPHP worker-mode request handling, creating root spans per frankenphp_handle_request invocation.",
    triggerFunction: "frankenphp_handle_request",
    configVar: "DD_TRACE_FRANKENPHP_ENABLED",
    spansCreated: ["frankenphp.request"],
    sourceFile:
      "src/DDTrace/Integrations/Frankenphp/FrankenphpIntegration.php",
  },
  {
    id: "roadrunner",
    name: "Roadrunner",
    category: "web-framework",
    description:
      "Traces Spiral RoadRunner HTTP worker request lifecycle, creating a new root span per waitRequest iteration.",
    triggerClass: "Spiral\\RoadRunner\\Http\\HttpWorker",
    triggerMethod: "waitRequest",
    configVar: "DD_TRACE_ROADRUNNER_ENABLED",
    spansCreated: ["roadrunner.request"],
    sourceFile:
      "src/DDTrace/Integrations/Roadrunner/RoadrunnerIntegration.php",
  },
  {
    id: "swoole",
    name: "Swoole",
    category: "web-framework",
    description:
      "Traces Swoole HTTP server request handling in coroutine-based long-running server processes.",
    triggerClass: "Swoole\\Http\\Server",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_SWOOLE_ENABLED",
    spansCreated: ["swoole.request"],
    sourceFile:
      "src/DDTrace/Integrations/Swoole/SwooleIntegration.php",
  },

  // ── HTTP Clients ────────────────────────────────────────────────────
  {
    id: "curl",
    name: "Curl",
    category: "http-client",
    description:
      "Traces curl_exec and curl_multi_exec calls, capturing HTTP method, URL, status code, and injecting distributed tracing headers.",
    triggerFunction: "curl_exec",
    configVar: "DD_TRACE_CURL_ENABLED",
    spansCreated: ["curl_exec", "curl_multi_exec"],
    sourceFile:
      "src/DDTrace/Integrations/Curl/CurlIntegration.php",
  },
  {
    id: "guzzle",
    name: "Guzzle",
    category: "http-client",
    description:
      "Traces GuzzleHttp client requests including transfer method, URL, and response status. Supports Guzzle 5, 6, and 7.",
    triggerClass: "GuzzleHttp\\Client",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_GUZZLE_ENABLED",
    spansCreated: ["GuzzleHttp\\Client.transfer", "GuzzleHttp\\Client.send"],
    sourceFile:
      "src/DDTrace/Integrations/Guzzle/GuzzleIntegration.php",
  },
  {
    id: "psr18",
    name: "PSR-18",
    category: "http-client",
    description:
      "Traces any PSR-18 compliant HTTP client via the ClientInterface::sendRequest hook, adding distributed tracing headers.",
    triggerClass: "Psr\\Http\\Client\\ClientInterface",
    triggerMethod: "sendRequest",
    configVar: "DD_TRACE_PSR18_ENABLED",
    spansCreated: ["psr18.client.request"],
    sourceFile:
      "src/DDTrace/Integrations/Psr18/Psr18Integration.php",
  },

  // ── Databases ───────────────────────────────────────────────────────
  {
    id: "pdo",
    name: "PDO",
    category: "database",
    description:
      "Traces PDO database connections, queries, prepared statement execution, and transactions.",
    triggerClass: "PDO",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_PDO_ENABLED",
    spansCreated: [
      "PDO.__construct",
      "PDO.exec",
      "PDO.query",
      "PDO.prepare",
      "PDOStatement.execute",
    ],
    sourceFile: "src/DDTrace/Integrations/PDO/PDOIntegration.php",
  },
  {
    id: "mysqli",
    name: "MySQLi",
    category: "database",
    description:
      "Traces MySQLi connections, queries, and prepared statements for both OOP and procedural interfaces.",
    triggerClass: "mysqli",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_MYSQLI_ENABLED",
    spansCreated: [
      "mysqli.__construct",
      "mysqli.query",
      "mysqli.prepare",
      "mysqli_stmt.execute",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Mysqli/MysqliIntegration.php",
  },
  {
    id: "eloquent",
    name: "Eloquent",
    category: "database",
    description:
      "Traces Laravel Eloquent ORM query builder operations including get, insert, update, delete, and model hydration.",
    triggerClass: "Illuminate\\Database\\Eloquent\\Builder",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_ELOQUENT_ENABLED",
    spansCreated: [
      "eloquent.get",
      "eloquent.insert",
      "eloquent.update",
      "eloquent.delete",
      "eloquent.destroy",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Eloquent/EloquentIntegration.php",
  },
  {
    id: "mongodb",
    name: "MongoDB",
    category: "database",
    description:
      "Traces MongoDB driver operations including queries, commands, bulk writes, and cursor iteration.",
    triggerClass: "mongodb\\driver\\manager",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_MONGODB_ENABLED",
    spansCreated: [
      "mongodb.driver.cmd",
      "mongodb.driver.query",
      "mongodb.driver.bulkwrite",
    ],
    sourceFile:
      "src/DDTrace/Integrations/MongoDB/MongoDBIntegration.php",
  },
  {
    id: "predis",
    name: "Predis",
    category: "database",
    description:
      "Traces Predis Redis client command execution, pipelining, and connection events.",
    triggerClass: "Predis\\Client",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_PREDIS_ENABLED",
    spansCreated: ["Predis.command", "Predis.pipeline"],
    sourceFile:
      "src/DDTrace/Integrations/Predis/PredisIntegration.php",
  },
  {
    id: "phpredis",
    name: "PHPRedis",
    category: "database",
    description:
      "Traces the phpredis C extension Redis commands including get, set, hget, lpush, and cluster operations.",
    triggerClass: "Redis",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_PHPREDIS_ENABLED",
    spansCreated: ["Redis.command", "RedisCluster.command"],
    sourceFile:
      "src/DDTrace/Integrations/PHPRedis/PHPRedisIntegration.php",
  },
  {
    id: "memcache",
    name: "Memcache",
    category: "database",
    description:
      "Traces the legacy Memcache extension operations including get, set, delete, and connection methods.",
    triggerClass: "Memcache",
    triggerMethod: "connect",
    configVar: "DD_TRACE_MEMCACHE_ENABLED",
    spansCreated: [
      "Memcache.get",
      "Memcache.set",
      "Memcache.delete",
      "Memcache.connect",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Memcache/MemcacheIntegration.php",
  },
  {
    id: "memcached",
    name: "Memcached",
    category: "database",
    description:
      "Traces the Memcached extension operations including get, set, delete, and multi-key operations.",
    triggerClass: "Memcached",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_MEMCACHED_ENABLED",
    spansCreated: [
      "Memcached.get",
      "Memcached.set",
      "Memcached.delete",
      "Memcached.getMulti",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Memcached/MemcachedIntegration.php",
  },
  {
    id: "elasticsearch",
    name: "Elasticsearch",
    category: "database",
    description:
      "Traces Elasticsearch PHP client operations including index, search, get, delete, and bulk requests.",
    triggerClass: "elasticsearch\\client",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_ELASTICSEARCH_ENABLED",
    spansCreated: [
      "Elasticsearch.Client.search",
      "Elasticsearch.Client.index",
      "Elasticsearch.Client.get",
      "Elasticsearch.Client.delete",
    ],
    sourceFile:
      "src/DDTrace/Integrations/ElasticSearch/V1/ElasticSearchIntegration.php",
  },
  {
    id: "google-spanner",
    name: "Google Spanner",
    category: "database",
    description:
      "Traces Google Cloud Spanner client operations including read, query, insert, update, and transaction handling.",
    triggerClass: "Google\\Cloud\\Spanner\\SpannerClient",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_GOOGLESPANNER_ENABLED",
    spansCreated: [
      "GoogleSpanner.query",
      "GoogleSpanner.read",
      "GoogleSpanner.insert",
      "GoogleSpanner.commit",
    ],
    sourceFile:
      "src/DDTrace/Integrations/GoogleSpanner/GoogleSpannerIntegration.php",
  },
  {
    id: "sqlsrv",
    name: "SQLSRV",
    category: "database",
    description:
      "Traces Microsoft SQL Server connections and queries via the sqlsrv procedural extension.",
    triggerFunction: "sqlsrv_connect",
    configVar: "DD_TRACE_SQLSRV_ENABLED",
    spansCreated: ["sqlsrv_connect", "sqlsrv_query", "sqlsrv_prepare"],
    sourceFile:
      "src/DDTrace/Integrations/SQLSRV/SQLSRVIntegration.php",
  },
  {
    id: "mongo",
    name: "Mongo (legacy)",
    category: "database",
    description:
      "Traces the legacy MongoDB extension (MongoClient) operations for applications using the older PHP driver.",
    triggerClass: "MongoClient",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_MONGO_ENABLED",
    spansCreated: [
      "MongoClient.__construct",
      "MongoCollection.find",
      "MongoCollection.insert",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Mongo/MongoIntegration.php",
  },

  // ── Message Queues ──────────────────────────────────────────────────
  {
    id: "amqp",
    name: "AMQP",
    category: "message-queue",
    description:
      "Traces php-amqplib connections, channel operations, message publishing, and consumption with distributed context propagation.",
    triggerClass: "PhpAmqpLib\\Connection\\AbstractConnection",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_AMQP_ENABLED",
    spansCreated: [
      "amqp.basic.publish",
      "amqp.basic.deliver",
      "amqp.basic.get",
    ],
    sourceFile:
      "src/DDTrace/Integrations/AMQP/AMQPIntegration.php",
  },
  {
    id: "kafka",
    name: "Kafka",
    category: "message-queue",
    description:
      "Traces RdKafka producer produce and consumer consume operations with distributed context propagation via message headers.",
    triggerClass: "RdKafka\\Producer",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_KAFKA_ENABLED",
    spansCreated: ["kafka.produce", "kafka.consume"],
    sourceFile:
      "src/DDTrace/Integrations/Kafka/KafkaIntegration.php",
  },
  {
    id: "laravel-queue",
    name: "Laravel Queue",
    category: "message-queue",
    description:
      "Traces Laravel queue job dispatching and processing, including batches and chained jobs, with distributed context linking.",
    triggerClass: "Illuminate\\Queue\\Worker",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_LARAVELQUEUE_ENABLED",
    spansCreated: [
      "laravel.queue.process",
      "laravel.queue.push",
      "laravel.queue.batch",
    ],
    sourceFile:
      "src/DDTrace/Integrations/LaravelQueue/LaravelQueueIntegration.php",
  },
  {
    id: "symfony-messenger",
    name: "Symfony Messenger",
    category: "message-queue",
    description:
      "Traces Symfony Messenger message dispatching and consumption through the message bus with distributed context propagation.",
    triggerClass: "Symfony\\Component\\Messenger\\Worker",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_SYMFONYMESSENGER_ENABLED",
    spansCreated: [
      "messenger.dispatch",
      "messenger.consume",
      "messenger.middleware",
    ],
    sourceFile:
      "src/DDTrace/Integrations/SymfonyMessenger/SymfonyMessengerIntegration.php",
  },

  // ── Other ───────────────────────────────────────────────────────────
  {
    id: "exec",
    name: "Exec",
    category: "other",
    description:
      "Traces shell command execution functions including exec, system, passthru, shell_exec, popen, and proc_open.",
    triggerFunction: "exec",
    configVar: "DD_TRACE_EXEC_ENABLED",
    spansCreated: [
      "exec",
      "system",
      "passthru",
      "shell_exec",
      "popen",
      "proc_open",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Exec/ExecIntegration.php",
  },
  {
    id: "filesystem",
    name: "Filesystem",
    category: "other",
    description:
      "Traces filesystem operations including file_get_contents, file_put_contents, fopen, and readfile calls.",
    triggerFunction: "file_get_contents",
    configVar: "DD_TRACE_FILESYSTEM_ENABLED",
    spansCreated: [
      "file_get_contents",
      "file_put_contents",
      "fopen",
      "readfile",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Filesystem/FilesystemIntegration.php",
  },
  {
    id: "pcntl",
    name: "PCNTL",
    category: "other",
    description:
      "Handles pcntl_fork, pcntl_rfork, and pcntl_forkx by flushing traces before fork and resetting tracer state in child.",
    triggerFunction: "pcntl_fork",
    configVar: "DD_TRACE_PCNTL_ENABLED",
    spansCreated: [],
    sourceFile:
      "src/DDTrace/Integrations/Pcntl/PcntlIntegration.php",
  },
  {
    id: "logs",
    name: "Logs",
    category: "other",
    description:
      "Injects trace correlation IDs (dd.trace_id, dd.span_id) into PSR-3 log messages for log-trace correlation.",
    triggerClass: "Psr\\Log\\LoggerInterface",
    triggerMethod: "emergency",
    configVar: "DD_TRACE_LOGS_ENABLED",
    spansCreated: [],
    sourceFile:
      "src/DDTrace/Integrations/Logs/LogsIntegration.php",
  },
  {
    id: "openai",
    name: "OpenAI",
    category: "other",
    description:
      "Traces OpenAI PHP client API calls including chat completions, embeddings, and image generation with token usage metrics.",
    triggerClass: "OpenAI\\Client",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_OPENAI_ENABLED",
    spansCreated: [
      "openai.chat",
      "openai.completions",
      "openai.embeddings",
    ],
    sourceFile:
      "src/DDTrace/Integrations/OpenAI/OpenAIIntegration.php",
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "other",
    description:
      "Traces Stripe PHP SDK API requests including payment intents, checkout sessions, and webhook event handling.",
    triggerClass: "Stripe\\Stripe",
    triggerMethod: "setApiKey",
    configVar: "DD_TRACE_STRIPE_ENABLED",
    spansCreated: [
      "stripe.api.request",
      "stripe.checkout.session.create",
      "stripe.payment_intent.create",
    ],
    sourceFile:
      "src/DDTrace/Integrations/Stripe/StripeIntegration.php",
  },
  {
    id: "ratchet",
    name: "Ratchet",
    category: "other",
    description:
      "Traces Ratchet WebSocket server connections and client connector operations.",
    triggerClass: "Ratchet\\Client\\Connector",
    triggerMethod: "__construct",
    configVar: "DD_TRACE_RATCHET_ENABLED",
    spansCreated: ["ratchet.connection", "ratchet.message"],
    sourceFile:
      "src/DDTrace/Integrations/Ratchet/RatchetIntegration.php",
  },
];
