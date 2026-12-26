// webpack parses each file of the package that an entry reaches: a call that it cannot follow fails the build (#5473).
export default {
    mode: 'production',
    entry: {main: './src/main.js', compat: './src/compat.js'},
    output: {publicPath: '/dist/'},
    performance: {hints: false},
    stats: 'summary',
};
