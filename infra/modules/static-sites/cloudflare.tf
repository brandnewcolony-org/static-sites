# DNS records pointing each domain to its Cloudflare Pages project

resource "cloudflare_record" "cname_root" {
  for_each = var.sites

  zone_id = each.value.cloudflare_zone_id
  name    = each.value.domain
  type    = "CNAME"
  content = "${local.pages_names[each.key]}.pages.dev"
  ttl     = 1
  proxied = true
}

resource "cloudflare_record" "cname_www" {
  for_each = var.sites

  zone_id = each.value.cloudflare_zone_id
  name    = "www"
  type    = "CNAME"
  content = "${local.pages_names[each.key]}.pages.dev"
  ttl     = 1
  proxied = true
}

# Pages' _redirects matches paths. Match the host at the zone instead.
resource "cloudflare_ruleset" "redirect_www" {
  for_each = { for key, site in var.sites : key => site if site.redirect_www }

  zone_id = each.value.cloudflare_zone_id
  name    = "Redirect www to ${each.value.domain}"
  kind    = "zone"
  phase   = "http_request_dynamic_redirect"

  rules {
    ref = "redirect_www_to_apex"
    # Managed robots.txt replaces a redirect with a 200 and drops the sitemap.
    expression = "http.host eq \"www.${each.value.domain}\" and http.request.uri.path ne \"/robots.txt\""
    action     = "redirect"
    enabled    = true
    action_parameters {
      from_value {
        status_code           = 301
        preserve_query_string = true
        target_url {
          expression = "concat(\"https://${each.value.domain}\", http.request.uri.path)"
        }
      }
    }
  }
}
