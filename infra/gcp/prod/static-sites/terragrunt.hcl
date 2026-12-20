include "root" {
  path = find_in_parent_folders()
}

terraform {
  source = "../../../modules/static-sites"
}

inputs = {
  cloudflare_api_token  = get_env("CLOUDFLARE_API_TOKEN")
  cloudflare_account_id = "991473580e3eb3a71145f144f59c77ac"

  sites = {
    uncommonthings = {
      domain             = "uncommonthings.co.uk"
      cloudflare_zone_id = "2942ea909444ea4b2c780127867eb9d4"
    }
    lesleytaker = {
      domain             = "lesleytaker.co.uk"
      cloudflare_zone_id = "168fbdf85555f717a6da6a3f3666c81e"
    }
    brandnewcolony = {
      domain             = "brandnewcolony.org"
      cloudflare_zone_id = "d479f419bfd1ce79c2b2644eea776b68"
    }
  }
}

# brandnewcolony.org was created on 20 December 2026 with this module, but from
# a local state: the state bucket could not be reached that day. These blocks
# bring its five resources into the real state on the next `terragrunt apply`,
# which should then report "5 to import, 0 to add, 2 to change, 0 to destroy".
# The two changes are its DNS records, and nothing changes at Cloudflare: the
# provider only fills in `content` and `allow_overwrite` in its own state
# (tried against an empty state the same day). Delete this block once that
# apply has run.
generate "imports" {
  path      = "imports.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<EOF
import {
  to = cloudflare_pages_project.site["brandnewcolony"]
  id = "991473580e3eb3a71145f144f59c77ac/brandnewcolony-org"
}

import {
  to = cloudflare_pages_domain.root["brandnewcolony"]
  id = "991473580e3eb3a71145f144f59c77ac/brandnewcolony-org/brandnewcolony.org"
}

import {
  to = cloudflare_pages_domain.www["brandnewcolony"]
  id = "991473580e3eb3a71145f144f59c77ac/brandnewcolony-org/www.brandnewcolony.org"
}

import {
  to = cloudflare_record.cname_root["brandnewcolony"]
  id = "d479f419bfd1ce79c2b2644eea776b68/1784300f8365483cb92ec4464cde0c31"
}

import {
  to = cloudflare_record.cname_www["brandnewcolony"]
  id = "d479f419bfd1ce79c2b2644eea776b68/711bf1ba0b1ca96bc7b4587fdcbc989c"
}
EOF
}
