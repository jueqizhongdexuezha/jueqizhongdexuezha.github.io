// 小松鼠 · 补给站（最小起步集）
// 共 157 词，喂完可解锁 repo 内 29/40 句的造句
window.CORE_GROUPS = [
  { name: "人称代词", ws: ["i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them", "my", "your", "his", "its", "our", "their", "this", "that", "these", "those"] },
  { name: "疑问词", ws: ["what", "when", "where", "who", "why", "how", "which", "whose", "whom"] },
  { name: "be · 有 · 做", ws: ["be", "have", "do"] },
  { name: "基础动词", ws: ["go", "come", "get", "make", "take", "see", "know", "like", "want", "need", "work", "study", "read", "write", "speak", "eat", "drink", "live", "think", "say", "tell", "give", "find", "help", "look", "watch", "open", "close", "buy", "sell", "run", "walk", "sit", "stand", "love", "hate", "start", "stop", "try", "use", "put", "keep", "become", "feel", "learn", "teach", "ask", "answer"] },
  { name: "基础名词", ws: ["water", "book", "food", "time", "day", "year", "people", "friend", "family", "school", "home", "city", "car", "house", "room", "student", "teacher", "money", "hand", "english", "bag", "tv", "door", "desk", "classroom"] },
  { name: "基础形容词", ws: ["good", "bad", "big", "small", "new", "old", "hot", "cold", "happy", "busy", "easy", "hard", "long", "short", "young"] },
  { name: "数量词", ws: ["much", "many", "some", "any", "few", "little", "all", "every"] },
  { name: "副词", ws: ["not", "very", "too", "also", "here", "there", "now", "then", "always", "often", "never"] },
  { name: "介词", ws: ["in", "on", "at", "to", "for", "with", "from", "by", "about", "of"] },
  { name: "连词", ws: ["and", "but", "or", "because", "if", "so"] },
];
window.CORE_WORDS = window.CORE_GROUPS.reduce(function(a,g){return a.concat(g.ws)}, []);
