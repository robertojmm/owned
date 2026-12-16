# To do

## Joining books that are the same

Providers sometimes list one book as two. For instance, Open Library keeps the film edition of *Dune* (ISBN 9788466376969) apart from every other edition, so having one does not tell that you have the other. `book_source` already lets several sources share a book, but nothing decides when they should.

Idea: ask [Jev](https://openrouter.ai/blog/insights/what-is-jev/), a model that answers yes or no with a probability, whether two books are the same.

- Ask only about likely pairs, such as books by the same author with similar titles, and only once for each pair.
- Join them automatically only when it is nearly certain. The catalog is shared, so a wrong answer affects everybody: the app would say that you have a book you do not.
- When in doubt, ask the user.
- Send only details of the books, never anything about users.
- To check: its price, and whether it has a free plan.
