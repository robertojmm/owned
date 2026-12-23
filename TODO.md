# To do

## Joining books that are the same

Providers sometimes list one book as two. For instance, Open Library keeps the film edition of *Dune* (ISBN 9788466376969) apart from every other edition, so having one does not tell that you have the other. `book_source` already lets several sources share a book, and admins can merge two books by hand from the admin panel, but nothing finds the pairs.

Idea: ask [Jev](https://openrouter.ai/blog/insights/what-is-jev/), a model that answers yes or no with a probability, whether two books are the same.

- Ask only about likely pairs, such as books by the same author with similar titles, and only once for each pair.
- Join them automatically only when it is nearly certain. The catalog is shared, so a wrong answer affects everybody: the app would say that you have a book you do not.
- When in doubt, leave it to an admin, who can merge them from the admin panel.
- Send only details of the books, never anything about users.
- To check: its price, and whether it has a free plan.

## Clearer test output

`pnpm test` prints every test of every package in the TAP format of `node:test`, mixed together, so a failure is hard to find among hundreds of lines, both locally and in CI.

- Use a shorter reporter, such as `spec` or `dot`, and print the details only of the tests that fail.
- Show at the end a summary of all the packages, with the failures listed together.
- In CI, run every package even when one fails, so one failure does not hide others.
