import * as anchor from '@coral-xyz/anchor'
import { Program } from '@coral-xyz/anchor'
import { Keypair, PublicKey } from '@solana/web3.js'
import { Voting } from '../target/types/voting'
import {startAnchor} from "solana-bankrun";
import {BankrunProvider} from "anchor-bankrun";

const IDL = require('../target/idl/voting.json')

const votingAddress = new PublicKey("Count3AcZucFDPSFBAeHkQ6AvttieKUkyJ8HiQGhQwe");

describe('Voting', () => {
  let context;
  let provider;
  anchor.setProvider(anchor.AnchorProvider.env())
  let votingProgram = anchor.workspace.Voting as Program<Voting>;

  beforeAll(async () => {
    // context = await startAnchor("", [{name: "voting", programId: votingAddress}], []);
    // provider = new BankrunProvider(context);

    // votingProgram = new Program<Voting>(IDL, provider);
  })

  it('Initialize Poll', async () => {

    await votingProgram.methods.initialisePoll(
      new anchor.BN(1),
      "Vote for your favourite travel destination",
      new anchor.BN(0),
      new anchor.BN(1759126538),
    ).rpc();

    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8)],
      votingAddress,
    )

    const poll = await votingProgram.account.poll.fetch(pollAddress);

    console.log(poll);

    expect(poll.pollId.toNumber()).toEqual(1);
    expect(poll.description).toEqual("Vote for your favourite travel destination");
    expect(poll.pollStart.toNumber()).toBeLessThan(poll.pollEnd.toNumber());
    
  });

  it('initialize candiate', async() =>{
    await votingProgram.methods.initializeCandidate(
      "Mountains",
      new anchor.BN(1),
    ).rpc();
    await votingProgram.methods.initializeCandidate(
      "Beach",
      new anchor.BN(1),
    ).rpc();
    await votingProgram.methods.initializeCandidate(
      "City",
      new anchor.BN(1),
    ).rpc();

    const [mountainAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Mountains")],
      votingAddress
    )
    const mountainCandidate = await votingProgram.account.candidate.fetch(mountainAddress);
    console.log(mountainCandidate);
    expect(mountainCandidate.candidateVotes.toNumber()).toEqual(0)

    const [beachAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Beach")],
      votingAddress
    )
    const beachCandidate = await votingProgram.account.candidate.fetch(beachAddress)
    console.log(beachCandidate);
    expect(beachCandidate.candidateVotes.toNumber()).toEqual(0)

    const [cityAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("City")],
      votingAddress
    )
    const cityCandidate = await votingProgram.account.candidate.fetch(cityAddress)
    console.log(cityCandidate);
    expect(cityCandidate.candidateVotes.toNumber()).toEqual(0)

  });

  it('vote', async () =>{
    const [pollAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8)],
      votingAddress,
    )

    const [mountainAddress] = PublicKey.findProgramAddressSync(
      [new anchor.BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
      votingAddress
    )

    await votingProgram.methods.vote(
      "Smooth",
      new anchor.BN(1),
    ).accounts({
      poll: pollAddress,
      candidate: mountainAddress,
    }).rpc();

    const MountainAddress = await votingProgram.account.candidate.fetch(mountainAddress)
    console.log(MountainAddress);
    expect(MountainAddress.candidateVotes.toNumber()).toEqual(1)
  });

})
