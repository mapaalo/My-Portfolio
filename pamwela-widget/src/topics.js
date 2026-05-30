// Hardcoded topic -> keyword map. An article belongs to a topic if any of
// the topic's keywords appears in its text (case-insensitive substring match).

export const topics = {
  Elections: ['election', 'vote', 'ECZ', 'candidate', 'ballot', 'polling'],
  Economy: ['kwacha', 'ZMW', 'inflation', 'Bank of Zambia', 'interest rate', 'budget'],
  Mining: ['copper', 'cobalt', 'lithium', 'mining', 'ZCCM', 'Copperbelt'],
  Football: ['FAZ', 'Chipolopolo', 'AFCON', 'Super League', 'Nkana', 'Zesco'],
  Government: ['parliament', 'minister', 'Hichilema', 'cabinet', 'state house', 'policy'],
};

// Stopwords excluded when computing trending terms.
export const stopwords = new Set([
  'the', 'a', 'an', 'is', 'in', 'of', 'to', 'and', 'for', 'with', 'that',
  'this', 'was', 'are',
]);
