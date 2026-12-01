/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'ik.imagekit.io',
                pathname: '**',
            },
        ],
    },
    // Enquiries are managed in Enquiro now; the old admin panel's links go there.
    async redirects() {
        return [
            { source: '/admin', destination: 'https://app.enquilo.com/login.php', permanent: false },
            { source: '/admin/:path*', destination: 'https://app.enquilo.com/login.php', permanent: false },
        ];
    },
}

export default nextConfig
