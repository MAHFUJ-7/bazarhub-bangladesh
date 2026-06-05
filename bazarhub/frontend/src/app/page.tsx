'use client';

import { motion } from 'framer-motion';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-gradient">BazarHub</span> Bangladesh
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Bangladesh's most trusted digital marketplace. Verified sellers, secure payments, and guaranteed trust.
          </p>
          
          <div className="flex gap-4 justify-center">
            <button className="btn-primary px-8 py-3 text-lg">
              Start Shopping
            </button>
            <button className="btn-outline px-8 py-3 text-lg">
              Become a Seller
            </button>
          </div>
        </motion.div>
      </section>

      {/* Trust Features */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Why Choose BazarHub?</h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: 'Verified Sellers',
              description: 'Every seller is NID verified with face matching technology',
              icon: '✓',
            },
            {
              title: 'Secure Payments',
              description: 'Escrow-based payment system protects your money until delivery',
              icon: '🔒',
            },
            {
              title: 'Trust Score',
              description: 'Dynamic trust scoring based on real transaction history',
              icon: '⭐',
            },
          ].map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className="card-hover p-6 text-center"
            >
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Trust Levels */}
      <section className="container mx-auto px-4 py-16 bg-muted/50 rounded-2xl">
        <h2 className="text-3xl font-bold text-center mb-4">Trust Level System</h2>
        <p className="text-muted-foreground text-center mb-12">
          Our transparent trust scoring helps you make informed decisions
        </p>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { level: 'Bronze', class: 'trust-bronze' },
            { level: 'Silver', class: 'trust-silver' },
            { level: 'Gold', class: 'trust-gold' },
            { level: 'Platinum', class: 'trust-platinum' },
            { level: 'Diamond', class: 'trust-diamond' },
          ].map((tier) => (
            <div key={tier.level} className={`${tier.class} justify-center py-4`}>
              {tier.level}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
