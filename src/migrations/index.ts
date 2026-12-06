import * as migration_20260811_103337_baseline_prod_schema from './20260811_103337_baseline_prod_schema';
import * as migration_20260811_103354_homepage_2a from './20260811_103354_homepage_2a';
import * as migration_20260814_141114_normalize_youth_team_names from './20260814_141114_normalize_youth_team_names';
import * as migration_20260816_123006_add_messages_contacts_pages from './20260816_123006_add_messages_contacts_pages';
import * as migration_20260913_074545 from './20260913_074545';
import * as migration_20260914_060139 from './20260914_060139';
import * as migration_20260914_174545 from './20260914_174545';
import * as migration_20260914_180444 from './20260914_180444';
import * as migration_20260930_133111 from './20260930_133111';
import * as migration_20261009_182825 from './20261009_182825';
import * as migration_20261010_065031 from './20261010_065031';
import * as migration_20261014_210738 from './20261014_210738';
import * as migration_20261015_071116 from './20261015_071116';
import * as migration_20261023_064539 from './20261023_064539';
import * as migration_20261023_071131 from './20261023_071131';
import * as migration_20261023_074509 from './20261023_074509';
import * as migration_20261127_181914 from './20261127_181914';
import * as migration_20261127_190042_pages_audience from './20261127_190042_pages_audience';
import * as migration_20261127_190100_pages_to_audiences from './20261127_190100_pages_to_audiences';
import * as migration_20261130_170000_membership_fees from './20261130_170000_membership_fees';
import * as migration_20261130_171000_lidmaatschap_page from './20261130_171000_lidmaatschap_page';
import * as migration_20261130_190000_document_cards from './20261130_190000_document_cards';
import * as migration_20261130_190000_jongste_jeugd_page from './20261130_190000_jongste_jeugd_page';
import * as migration_20261130_190530_membership_fees_into_block from './20261130_190530_membership_fees_into_block';
import * as migration_20261130_193000_jongste_jeugd_contacts from './20261130_193000_jongste_jeugd_contacts';
import * as migration_20261130_193014_wedstrijdsecretariaat from './20261130_193014_wedstrijdsecretariaat';
import * as migration_20261130_200000_hide_ledenadministratie_on_contact from './20261130_200000_hide_ledenadministratie_on_contact';
import * as migration_20261201_200050_training_times_products from './20261201_200050_training_times_products';
import * as migration_20261201_230001_training_times from './20261201_230001_training_times';
import * as migration_20261201_230002_training_times_links from './20261201_230002_training_times_links';
import * as migration_20261201_230003_first_team_training_times from './20261201_230003_first_team_training_times';
import * as migration_20261201_230004_clubartikelen_page from './20261201_230004_clubartikelen_page';
import * as migration_20261201_230005_clubartikelen_compact from './20261201_230005_clubartikelen_compact';
import * as migration_20261201_230006_fanshop from './20261201_230006_fanshop';
import * as migration_20261204_081940_mcp_api_keys from './20261204_081940_mcp_api_keys';
import * as migration_20261204_154518_mcp_own_keys from './20261204_154518_mcp_own_keys';
import * as migration_20261205_131126_mcp_upload_batch from './20261205_131126_mcp_upload_batch';

export const migrations = [
  {
    up: migration_20260811_103337_baseline_prod_schema.up,
    down: migration_20260811_103337_baseline_prod_schema.down,
    name: '20260811_103337_baseline_prod_schema',
  },
  {
    up: migration_20260811_103354_homepage_2a.up,
    down: migration_20260811_103354_homepage_2a.down,
    name: '20260811_103354_homepage_2a',
  },
  {
    up: migration_20260814_141114_normalize_youth_team_names.up,
    down: migration_20260814_141114_normalize_youth_team_names.down,
    name: '20260814_141114_normalize_youth_team_names',
  },
  {
    up: migration_20260816_123006_add_messages_contacts_pages.up,
    down: migration_20260816_123006_add_messages_contacts_pages.down,
    name: '20260816_123006_add_messages_contacts_pages',
  },
  {
    up: migration_20260913_074545.up,
    down: migration_20260913_074545.down,
    name: '20260913_074545',
  },
  {
    up: migration_20260914_060139.up,
    down: migration_20260914_060139.down,
    name: '20260914_060139',
  },
  {
    up: migration_20260914_174545.up,
    down: migration_20260914_174545.down,
    name: '20260914_174545',
  },
  {
    up: migration_20260914_180444.up,
    down: migration_20260914_180444.down,
    name: '20260914_180444',
  },
  {
    up: migration_20260930_133111.up,
    down: migration_20260930_133111.down,
    name: '20260930_133111',
  },
  {
    up: migration_20261009_182825.up,
    down: migration_20261009_182825.down,
    name: '20261009_182825',
  },
  {
    up: migration_20261010_065031.up,
    down: migration_20261010_065031.down,
    name: '20261010_065031',
  },
  {
    up: migration_20261014_210738.up,
    down: migration_20261014_210738.down,
    name: '20261014_210738',
  },
  {
    up: migration_20261015_071116.up,
    down: migration_20261015_071116.down,
    name: '20261015_071116',
  },
  {
    up: migration_20261023_064539.up,
    down: migration_20261023_064539.down,
    name: '20261023_064539',
  },
  {
    up: migration_20261023_071131.up,
    down: migration_20261023_071131.down,
    name: '20261023_071131',
  },
  {
    up: migration_20261023_074509.up,
    down: migration_20261023_074509.down,
    name: '20261023_074509',
  },
  {
    up: migration_20261127_181914.up,
    down: migration_20261127_181914.down,
    name: '20261127_181914',
  },
  {
    up: migration_20261127_190042_pages_audience.up,
    down: migration_20261127_190042_pages_audience.down,
    name: '20261127_190042_pages_audience',
  },
  {
    up: migration_20261127_190100_pages_to_audiences.up,
    down: migration_20261127_190100_pages_to_audiences.down,
    name: '20261127_190100_pages_to_audiences',
  },
  {
    up: migration_20261130_170000_membership_fees.up,
    down: migration_20261130_170000_membership_fees.down,
    name: '20261130_170000_membership_fees',
  },
  {
    up: migration_20261130_171000_lidmaatschap_page.up,
    down: migration_20261130_171000_lidmaatschap_page.down,
    name: '20261130_171000_lidmaatschap_page',
  },
  {
    up: migration_20261130_190000_document_cards.up,
    down: migration_20261130_190000_document_cards.down,
    name: '20261130_190000_document_cards',
  },
  {
    up: migration_20261130_190000_jongste_jeugd_page.up,
    down: migration_20261130_190000_jongste_jeugd_page.down,
    name: '20261130_190000_jongste_jeugd_page',
  },
  {
    up: migration_20261130_190530_membership_fees_into_block.up,
    down: migration_20261130_190530_membership_fees_into_block.down,
    name: '20261130_190530_membership_fees_into_block',
  },
  {
    up: migration_20261130_193000_jongste_jeugd_contacts.up,
    down: migration_20261130_193000_jongste_jeugd_contacts.down,
    name: '20261130_193000_jongste_jeugd_contacts',
  },
  {
    up: migration_20261130_193014_wedstrijdsecretariaat.up,
    down: migration_20261130_193014_wedstrijdsecretariaat.down,
    name: '20261130_193014_wedstrijdsecretariaat',
  },
  {
    up: migration_20261130_200000_hide_ledenadministratie_on_contact.up,
    down: migration_20261130_200000_hide_ledenadministratie_on_contact.down,
    name: '20261130_200000_hide_ledenadministratie_on_contact',
  },
  {
    up: migration_20261201_200050_training_times_products.up,
    down: migration_20261201_200050_training_times_products.down,
    name: '20261201_200050_training_times_products',
  },
  {
    up: migration_20261201_230001_training_times.up,
    down: migration_20261201_230001_training_times.down,
    name: '20261201_230001_training_times',
  },
  {
    up: migration_20261201_230002_training_times_links.up,
    down: migration_20261201_230002_training_times_links.down,
    name: '20261201_230002_training_times_links',
  },
  {
    up: migration_20261201_230003_first_team_training_times.up,
    down: migration_20261201_230003_first_team_training_times.down,
    name: '20261201_230003_first_team_training_times',
  },
  {
    up: migration_20261201_230004_clubartikelen_page.up,
    down: migration_20261201_230004_clubartikelen_page.down,
    name: '20261201_230004_clubartikelen_page',
  },
  {
    up: migration_20261201_230005_clubartikelen_compact.up,
    down: migration_20261201_230005_clubartikelen_compact.down,
    name: '20261201_230005_clubartikelen_compact',
  },
  {
    up: migration_20261201_230006_fanshop.up,
    down: migration_20261201_230006_fanshop.down,
    name: '20261201_230006_fanshop',
  },
  {
    up: migration_20261204_081940_mcp_api_keys.up,
    down: migration_20261204_081940_mcp_api_keys.down,
    name: '20261204_081940_mcp_api_keys',
  },
  {
    up: migration_20261204_154518_mcp_own_keys.up,
    down: migration_20261204_154518_mcp_own_keys.down,
    name: '20261204_154518_mcp_own_keys',
  },
  {
    up: migration_20261205_131126_mcp_upload_batch.up,
    down: migration_20261205_131126_mcp_upload_batch.down,
    name: '20261205_131126_mcp_upload_batch'
  },
];
