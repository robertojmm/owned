import { Query } from '@owned/domain-driven-design-application';

import type { AdminReports } from '../ports/admin-reports';
import type { PageView, ReaderView } from '../views/admin-views';

export const READERS_PER_PAGE = 25;

export interface ListReadersInput {
  search?: string;
  page?: number;
}

export class ListReadersQuery extends Query<ListReadersInput, PageView<ReaderView>> {
  constructor(private readonly reports: AdminReports) {
    super();
  }

  async execute({ search = '', page = 1 }: ListReadersInput): Promise<PageView<ReaderView>> {
    const { rows, total } = await this.reports.readers(search.trim().toLowerCase(), {
      offset: (page - 1) * READERS_PER_PAGE,
      limit: READERS_PER_PAGE,
    });

    return {
      items: rows.map(({ role, banReason, createdAt, lastActiveAt, ...row }) => ({
        ...row,
        isAdmin: role.split(',').includes('admin'),
        isReviewer: role.split(',').includes('reviewer'),
        banReason: banReason ?? undefined,
        createdAt: createdAt.toISOString(),
        lastActiveAt: lastActiveAt?.toISOString(),
      })),
      total,
      page,
      pageSize: READERS_PER_PAGE,
    };
  }
}
