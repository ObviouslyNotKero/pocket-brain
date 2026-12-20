import argparse
import datetime
import functools
import http.server
import os
import threading
import time

from playwright.sync_api import sync_playwright

ROUTES = ['', 'gym', 'food', 'log', 'journal', 'settings', 'tasks', 'weather', 'ring', 'progress', 'workout']


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_head(self):
        path = self.translate_path(self.path.split('?')[0])
        if not os.path.exists(path) and '.' not in os.path.basename(self.path.split('?')[0]):
            self.path = '/index.html'
        return super().send_head()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('dist')
    parser.add_argument('out')
    parser.add_argument('--port', type=int, default=8800)
    parser.add_argument('--routes', default=','.join(ROUTES))
    parser.add_argument('--at', default='2026-12-20T09:30:00')
    parser.add_argument('--height', type=int, default=2200)
    parser.add_argument('--chrome', default=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    args = parser.parse_args()
    os.makedirs(args.out, exist_ok=True)
    server = http.server.ThreadingHTTPServer(('127.0.0.1', args.port), functools.partial(Handler, directory=args.dist))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    at = datetime.datetime.fromisoformat(args.at).replace(tzinfo=datetime.timezone.utc)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chrome, args=['--no-sandbox'])
        for route in [r for r in args.routes.split(',')]:
            page = browser.new_page(timezone_id='UTC', viewport={'width': 390, 'height': args.height}, device_scale_factor=2)
            page.clock.install(time=at)
            page.on('pageerror', lambda e, r=route: errors.append(f'{r or "today"}: {e}'))
            page.goto(f'http://127.0.0.1:{args.port}/{route}')
            page.clock.run_for(6000)
            time.sleep(2)
            name = route or 'today'
            page.screenshot(path=os.path.join(args.out, f'{name}.png'))
            page.close()
        browser.close()
    server.shutdown()
    for e in errors:
        print('page error', e)
    print('saved', args.out)


if __name__ == '__main__':
    main()
